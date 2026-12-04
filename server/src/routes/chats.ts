import { Router } from 'express';
import { z } from 'zod';
import type { User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { BLOCK_HOURS, detectOffsite, maskContacts, STRIKES_LIMIT } from '../services/contacts.js';

export const chats = Router();

const firstName = (name: string) => name.split(' ')[0];

// Чат доступний лише його замовнику та майстру
async function loadChat(id: string, user: User) {
  const chat = await prisma.chat.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true } },
      master: { select: { slug: true, name: true, district: true, responseHours: true, category: { select: { name: true } } } },
    },
  });
  const mine = chat && (user.role === 'CUSTOMER' ? chat.customerId === user.id : chat.masterId === user.masterId);
  if (!chat || !mine) throw new HttpError(404, 'chat not found');
  return chat;
}

chats.get('/chats', async (req, res) => {
  const user = await requireUser(req);
  const where = user.role === 'CUSTOMER' ? { customerId: user.id } : { masterId: user.masterId ?? '-' };
  const list = await prisma.chat.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      customer: { select: { name: true } },
      master: { select: { slug: true, name: true, category: { select: { name: true } } } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });
  const otherRole = user.role === 'CUSTOMER' ? 'MASTER' : 'CUSTOMER';
  const out = await Promise.all(
    list.map(async (c) => {
      const readAt = user.role === 'CUSTOMER' ? c.customerReadAt : c.masterReadAt;
      const unread = await prisma.chatMessage.count({
        where: { chatId: c.id, senderRole: otherRole, ...(readAt ? { createdAt: { gt: readAt } } : {}) },
      });
      const last = c.messages[0];
      return {
        id: c.id,
        title: user.role === 'CUSTOMER' ? c.master.name : firstName(c.customer.name),
        subtitle: user.role === 'CUSTOMER' ? c.master.category.name : `Замовник, пише про: ${c.master.category.name.toLowerCase()}`,
        masterSlug: c.master.slug,
        last: last ? { text: last.text, mine: last.senderRole === user.role, at: last.createdAt } : null,
        unread,
        updatedAt: c.updatedAt,
      };
    }),
  );
  res.json(out);
});

// Замовник відкриває чат з майстром: наявний або новий
chats.post('/chats', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const { slug } = z.object({ slug: z.string().max(80) }).parse(req.body);
  const master = await prisma.master.findUnique({ where: { slug }, select: { id: true } });
  if (!master) throw new HttpError(404, 'master not found');
  const chat = await prisma.chat.upsert({
    where: { customerId_masterId: { customerId: user.id, masterId: master.id } },
    create: { customerId: user.id, masterId: master.id, customerReadAt: new Date() },
    update: {},
  });
  res.status(201).json({ id: chat.id });
});

chats.get('/chats/:id', async (req, res) => {
  const user = await requireUser(req);
  const chat = await loadChat(req.params.id, user);
  const messages = await prisma.chatMessage.findMany({ where: { chatId: chat.id }, orderBy: { createdAt: 'asc' } });
  const now = new Date();
  await prisma.chat.update({
    where: { id: chat.id },
    data: user.role === 'CUSTOMER' ? { customerReadAt: now } : { masterReadAt: now },
    select: { id: true },
  });
  // Позначка "прочитано" для своїх повідомлень: коли співрозмовник востаннє відкривав чат
  const otherReadAt = user.role === 'CUSTOMER' ? chat.masterReadAt : chat.customerReadAt;
  res.json({
    id: chat.id,
    role: user.role,
    customerName: firstName(chat.customer.name),
    master: chat.master,
    otherReadAt,
    rules: {
      limit: STRIKES_LIMIT,
      blockHours: BLOCK_HOURS,
      strikes: user.role === 'CUSTOMER' ? chat.customerStrikes : chat.masterStrikes,
      blockedUntil: (() => {
        const u = user.role === 'CUSTOMER' ? chat.customerBlockedUntil : chat.masterBlockedUntil;
        return u && u > now ? u : null;
      })(),
    },
    messages: messages.map((m) => ({ id: m.id, text: m.text, mine: m.senderRole === user.role, masked: m.masked, offsite: m.offsite, at: m.createdAt })),
  });
});

chats.post('/chats/:id/messages', async (req, res) => {
  const user = await requireUser(req);
  const chat = await loadChat(req.params.id, user);
  const { text } = z.object({ text: z.string().trim().min(1).max(1000) }).parse(req.body);
  const isCustomer = user.role === 'CUSTOMER';
  const now = new Date();
  const blockedUntil = isCustomer ? chat.customerBlockedUntil : chat.masterBlockedUntil;
  if (blockedUntil && blockedUntil > now) throw new HttpError(423, 'chat blocked');

  const clean = maskContacts(text);
  const offsite = detectOffsite(text);
  const violation = clean.masked || offsite;
  // Правило як у Rabotniki.UA: виводити розмову з платформи заборонено. Тут мʼякше: 3 порушення закривають чат на добу.
  let strikes = isCustomer ? chat.customerStrikes : chat.masterStrikes;
  let until: Date | null = null;
  if (violation) {
    strikes += 1;
    if (strikes >= STRIKES_LIMIT) {
      until = new Date(now.getTime() + BLOCK_HOURS * 3_600_000);
      strikes = 0;
    }
  }
  const [msg] = await prisma.$transaction([
    prisma.chatMessage.create({ data: { chatId: chat.id, senderRole: user.role, text: clean.text, masked: clean.masked, offsite } }),
    prisma.chat.update({
      where: { id: chat.id },
      data: isCustomer
        ? { customerReadAt: now, ...(violation && { customerStrikes: strikes, customerBlockedUntil: until }) }
        : { masterReadAt: now, ...(violation && { masterStrikes: strikes, masterBlockedUntil: until }) },
    }),
  ]);
  res.status(201).json({
    message: { id: msg.id, text: msg.text, mine: true, masked: msg.masked, offsite: msg.offsite, at: msg.createdAt },
    strikes: until ? STRIKES_LIMIT : strikes,
    blockedUntil: until,
  });
});
