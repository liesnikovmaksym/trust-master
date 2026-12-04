import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { env } from '../lib/env.js';
import { HttpError } from '../lib/http.js';
import { quote } from '../services/fee.js';
import { addDays, masterStats, publicDeal, REVIEW_MAX_DAYS, REVIEW_MIN_DAYS, REVIEW_OPEN_DAYS, reviewVisible, toMasterSummary } from '../services/masters.js';
import { buildResults, resultsCsv } from '../services/results.js';
import { chats } from './chats.js';
import { friends } from './friends.js';
import { checkPassword, hashPassword, newToken, publicUser, requireUser } from '../lib/auth.js';
import type { User } from '@prisma/client';

export const api = Router();
api.use(chats);
api.use(friends);

api.get('/health', async (_req, res) => {
  let db = 'down';
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = 'up';
  } catch {
    /* db unavailable */
  }
  res.json({ status: 'ok', db, time: new Date().toISOString() });
});

api.get('/categories', async (_req, res) => {
  const cats = await prisma.category.findMany({
    orderBy: { sort: 'asc' },
    include: { _count: { select: { masters: true } } },
  });
  res.json(cats.map((c) => ({ slug: c.slug, name: c.name, masters: c._count.masters })));
});

api.get('/districts', async (_req, res) => {
  const rows = await prisma.master.findMany({ select: { district: true }, distinct: ['district'], orderBy: { district: 'asc' } });
  res.json(rows.map((r) => r.district));
});

api.get('/masters', async (req, res) => {
  const q = z
    .object({ category: z.string().optional(), district: z.string().optional(), search: z.string().optional() })
    .parse(req.query);
  const masters = await prisma.master.findMany({
    where: {
      category: q.category ? { slug: q.category } : undefined,
      district: q.district || undefined,
      OR: q.search
        ? [{ name: { contains: q.search, mode: 'insensitive' } }, { bio: { contains: q.search, mode: 'insensitive' } }]
        : undefined,
    },
    include: { category: true, deals: true },
  });
  res.json(masters.map(toMasterSummary));
});

api.get('/masters/:slug', async (req, res) => {
  const m = await prisma.master.findUnique({
    where: { slug: req.params.slug },
    include: {
      category: true,
      deals: { orderBy: { completedAt: 'desc' }, include: {
          reviewPhotos: { select: { id: true }, orderBy: { createdAt: 'asc' } },
          order: {
            select: {
              number: true,
              act: true,
              updates: { where: { kind: 'STAGE' }, select: { photos: { select: { id: true, phase: true } } } },
            },
          },
        } },
    },
  });
  if (!m) throw new HttpError(404, 'master not found');
  const { phoneTail, categoryId, ...rest } = m;
  res.json({ ...rest, deals: m.deals.map(publicDeal), category: { slug: m.category.slug, name: m.category.name }, stats: masterStats(m) });
});

api.get('/quote', (req, res) => {
  const { price } = z.object({ price: z.coerce.number().int().min(100).max(10_000_000) }).parse(req.query);
  res.json(quote(price));
});

// ---- Сесії тестування ----
api.post('/sessions', async (req, res) => {
  const body = z.object({ participant: z.string().max(12).regex(/^[A-Za-z0-9_-]*$/).optional() }).parse(req.body);
  const s = await prisma.testSession.create({
    data: {
      participant: body.participant || null,
      seed: Math.floor(Math.random() * 1_000_000),
      userAgent: req.get('user-agent')?.slice(0, 200),
    },
  });
  res.status(201).json({ id: s.id, participant: s.participant, seed: s.seed });
});

api.get('/sessions/:id', async (req, res) => {
  const s = await prisma.testSession.findUnique({ where: { id: req.params.id } });
  if (!s) throw new HttpError(404, 'session not found');
  res.json({ id: s.id, participant: s.participant, seed: s.seed });
});

api.post('/events', async (req, res) => {
  const body = z
    .object({
      sessionId: z.string(),
      type: z.string().max(40),
      path: z.string().max(200).optional(),
      payload: z.record(z.string(), z.unknown()).optional(),
    })
    .parse(req.body);
  await prisma.event.create({
    data: { sessionId: body.sessionId, type: body.type, path: body.path, payload: (body.payload ?? undefined) as object | undefined },
  }).catch(() => undefined);
  res.status(204).end();
});

function parseImage(dataUrl: string) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
  if (!m) throw new HttpError(400, 'bad image');
  return { mime: m[1], data: Buffer.from(m[2], 'base64') };
}

// Фото до відгуку. Id довгі й випадкові, а в публічний профіль вони потрапляють лише після публікації відгуку.
api.get('/review-photos/:id', async (req, res) => {
  const p = await prisma.reviewPhoto.findUnique({ where: { id: req.params.id } });
  if (!p) throw new HttpError(404, 'photo not found');
  res.set('Content-Type', p.mime).set('Cache-Control', 'private, max-age=86400').send(Buffer.from(p.data));
});

// Фото етапів. Id випадкові й довгі, тож у POC віддаємо без входу (тег img не надсилає токен).
api.get('/photos/:id', async (req, res) => {
  const p = await prisma.stagePhoto.findUnique({ where: { id: req.params.id } });
  if (!p) throw new HttpError(404, 'photo not found');
  res.set('Content-Type', p.mime).set('Cache-Control', 'private, max-age=86400').send(Buffer.from(p.data));
});

// ---- Акаунти ----
const DEMO_PASSWORD = 'demo1234';
const grn = (n: number) => `${new Intl.NumberFormat('uk-UA').format(n)} грн`;

const authOut = async (userId: string) => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { master: { select: { slug: true } } } });
  return { ...publicUser(u), masterSlug: u.master?.slug ?? null };
};

api.post('/auth/register', async (req, res) => {
  const body = z
    .object({ name: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email().max(120), password: z.string().min(6).max(100) })
    .parse(req.body);
  if (await prisma.user.findUnique({ where: { email: body.email } })) throw new HttpError(409, 'email taken');
  const u = await prisma.user.create({
    data: { role: 'CUSTOMER', name: body.name, email: body.email, passwordHash: hashPassword(body.password), token: newToken() },
  });
  res.status(201).json({ token: u.token, user: await authOut(u.id) });
});

api.post('/auth/login', async (req, res) => {
  const body = z.object({ email: z.string().trim().toLowerCase(), password: z.string() }).parse(req.body);
  const u = await prisma.user.findUnique({ where: { email: body.email } });
  if (!u || !checkPassword(body.password, u.passwordHash)) throw new HttpError(401, 'bad credentials');
  res.json({ token: u.token, user: await authOut(u.id) });
});

api.get('/auth/me', async (req, res) => {
  const u = await requireUser(req);
  res.json(await authOut(u.id));
});

// Демо-акаунти для показу двох ролей. Пароль у всіх однаковий.
api.get('/auth/demo', async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: '@demo.ua' } },
    include: { master: { select: { district: true, category: { select: { name: true } } } } },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
  });
  res.json({
    password: DEMO_PASSWORD,
    users: users.map((u) => ({
      email: u.email,
      name: u.name,
      role: u.role,
      note: u.master ? `${u.master.category.name}, ${u.master.district}` : null,
    })),
  });
});

// ---- Замовлення ----
const orderInput = z.object({
  sessionId: z.string(),
  masterSlug: z.string(),
  description: z.string().trim().min(3).max(1000),
  area: z.coerce.number().int().min(1).max(500).optional(),
  price: z.coerce.number().int().min(100).max(10_000_000),
  preferredDate: z.string().max(20).optional(),
  paymentMethod: z.enum(['PLATFORM', 'DIRECT']),
});

api.post('/orders', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const body = orderInput.parse(req.body);
  const master = await prisma.master.findUnique({ where: { slug: body.masterSlug } });
  if (!master) throw new HttpError(404, 'master not found');
  // сесія з браузера могла зникнути після повторного засіву бази: тоді заводимо нову
  const session =
    (await prisma.testSession.findUnique({ where: { id: body.sessionId } })) ??
    (await prisma.testSession.create({ data: { seed: Math.floor(Math.random() * 1_000_000), userAgent: req.get('user-agent')?.slice(0, 200) } }));
  const platform = body.paymentMethod === 'PLATFORM';
  const q = platform ? quote(body.price) : { price: body.price, serviceFee: 0, total: body.price };
  const order = await prisma.order.create({
    data: {
      sessionId: session.id,
      customerId: user.id,
      masterId: master.id,
      description: body.description,
      area: body.area,
      price: q.price,
      serviceFee: q.serviceFee,
      total: q.total,
      preferredDate: body.preferredDate,
      paymentMethod: body.paymentMethod,
      status: platform ? 'HELD' : 'DIRECT',
      updates: {
        create: platform
          ? [{ kind: 'CREATED' }, { kind: 'PAID', text: `Оплачено ${grn(q.total)}, кошти утримуються до підписання акта` }]
          : [{ kind: 'CREATED' }, { kind: 'DIRECT', text: 'Замовник отримав контакт майстра' }],
      },
    },
  });
  res.status(201).json({ id: order.id, number: order.number });
});

const orderInclude = {
  master: { select: { slug: true, name: true, district: true, phoneTail: true } },
  customer: { select: { name: true } },
  updates: { orderBy: { createdAt: 'asc' as const }, include: { photos: { select: { id: true, phase: true }, orderBy: { createdAt: 'asc' as const } } } },
  act: true,
  deal: { select: { reviewText: true, reviewWrittenAt: true, reviewPublishAt: true, reviewPhotos: { select: { id: true }, orderBy: { createdAt: 'asc' as const } } } },
};

api.get('/orders', async (req, res) => {
  const user = await requireUser(req);
  const orders = await prisma.order.findMany({
    where: user.role === 'MASTER' ? { masterId: user.masterId ?? '-' } : { customerId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { master: { select: { slug: true, name: true, district: true } }, customer: { select: { name: true } } },
  });
  res.json(orders);
});

// Замовлення бачать лише його замовник і майстер.
async function loadOrder(id: string, user: User) {
  const o = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!o) throw new HttpError(404, 'order not found');
  const isCustomer = user.role === 'CUSTOMER' && o.customerId === user.id;
  const isMaster = user.role === 'MASTER' && o.masterId === user.masterId;
  if (!isCustomer && !isMaster) throw new HttpError(404, 'order not found');
  return o;
}

function orderOut(o: Awaited<ReturnType<typeof loadOrder>>, user: User) {
  // Телефон відкривається лише для прямої домовленості; у демо цифри замасковано.
  const phone = o.paymentMethod === 'DIRECT' ? `0XX XXX XX ${o.master.phoneTail}` : null;
  const { phoneTail, ...master } = o.master;
  const { deal, ...rest } = o;
  // майстер не бачить, коли замовник написав чи показав відгук: інакше затримка втрачає сенс
  const updates = user.role === 'MASTER' ? o.updates.filter((u) => !u.kind.startsWith('REVIEW')) : o.updates;
  return { ...rest, updates, master, phone, review: user.role === 'CUSTOMER' ? reviewState(o) : null };
}

// Стан відгуку для замовника. Точну випадкову дату публікації не показуємо, лише межі.
function reviewState(o: Awaited<ReturnType<typeof loadOrder>>) {
  const confirmedAt = o.act?.confirmedAt;
  if (o.status !== 'COMPLETED' || !confirmedAt || !o.deal) return null;
  const now = new Date();
  const d = o.deal;
  const written = d.reviewWrittenAt;
  const published = !!d.reviewText && reviewVisible(d, now);
  return {
    now,
    openAt: addDays(confirmedAt, REVIEW_OPEN_DAYS),
    canWrite: !d.reviewText && now >= addDays(confirmedAt, REVIEW_OPEN_DAYS),
    text: d.reviewText,
    photos: d.reviewPhotos.map((p) => p.id),
    writtenAt: written,
    showFrom: written ? addDays(written, REVIEW_MIN_DAYS) : null,
    latestAt: written ? addDays(written, REVIEW_MAX_DAYS) : null,
    published,
    publishedAt: published ? d.reviewPublishAt : null,
  };
}

api.get('/orders/:id', async (req, res) => {
  const user = await requireUser(req);
  res.json(orderOut(await loadOrder(req.params.id, user), user));
});

const expect = (status: string, allowed: string[]) => {
  if (!allowed.includes(status)) throw new HttpError(409, `wrong status ${status}`);
};

// Майстер підтверджує готовність приступити після того, як кошти надійшли на утримання.
api.post('/orders/:id/ready', async (req, res) => {
  const user = await requireUser(req, 'MASTER');
  const o = await loadOrder(req.params.id, user);
  expect(o.status, ['HELD']);
  await prisma.order.update({
    where: { id: o.id },
    data: { status: 'IN_PROGRESS', updates: { create: { kind: 'READY', text: 'Майстер підтвердив готовність приступити до роботи' } } },
  });
  res.json(orderOut(await loadOrder(o.id, user), user));
});

api.post('/orders/:id/stages', async (req, res) => {
  const user = await requireUser(req, 'MASTER');
  const body = z
    .object({
      text: z.string().trim().max(500).optional(),
      photos: z
        .array(z.object({ phase: z.enum(['BEFORE', 'DURING', 'AFTER']), dataUrl: z.string().max(3_000_000) }))
        .max(9)
        .default([]),
    })
    .refine((b) => (b.text?.length ?? 0) >= 3 || b.photos.length > 0, 'text or photo required')
    .parse(req.body);
  const photos = body.photos.map((p) => {
    return { phase: p.phase, ...parseImage(p.dataUrl) };
  });
  const o = await loadOrder(req.params.id, user);
  expect(o.status, ['IN_PROGRESS']);
  await prisma.orderUpdate.create({
    data: { orderId: o.id, kind: 'STAGE', text: body.text || null, photos: { create: photos } },
  });
  res.status(201).json(orderOut(await loadOrder(o.id, user), user));
});

api.post('/orders/:id/act', async (req, res) => {
  const user = await requireUser(req, 'MASTER');
  const body = z
    .object({
      worksDone: z.string().trim().min(10).max(2000),
      materials: z.string().trim().max(500).optional(),
      area: z.coerce.number().int().min(1).max(500).optional(),
      warrantyMonths: z.coerce.number().int().min(0).max(60),
    })
    .parse(req.body);
  const o = await loadOrder(req.params.id, user);
  expect(o.status, ['IN_PROGRESS']);
  const act = { ...body, materials: body.materials || null, area: body.area ?? null, amount: o.price, submittedAt: new Date() };
  await prisma.order.update({
    where: { id: o.id },
    data: {
      status: 'ACT_SUBMITTED',
      act: { upsert: { create: act, update: act } },
      updates: { create: { kind: 'ACT_SUBMITTED', text: 'Майстер завершив роботу і надіслав акт виконаних робіт' } },
    },
  });
  res.json(orderOut(await loadOrder(o.id, user), user));
});

api.post('/orders/:id/act/return', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const { comment } = z.object({ comment: z.string().trim().min(3).max(500) }).parse(req.body);
  const o = await loadOrder(req.params.id, user);
  expect(o.status, ['ACT_SUBMITTED']);
  await prisma.order.update({
    where: { id: o.id },
    data: { status: 'IN_PROGRESS', updates: { create: { kind: 'ACT_RETURNED', text: comment } } },
  });
  res.json(orderOut(await loadOrder(o.id, user), user));
});

// Замовник підписує акт: кошти виплачуються майстру, угода з актом іде в його історію.
api.post('/orders/:id/act/confirm', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const o = await loadOrder(req.params.id, user);
  expect(o.status, ['ACT_SUBMITTED']);
  if (!o.act) throw new HttpError(409, 'no act');
  const master = await prisma.master.findUniqueOrThrow({ where: { id: o.masterId }, include: { category: true, _count: { select: { deals: true } } } });
  const repeat = (await prisma.order.count({ where: { customerId: user.id, masterId: o.masterId, status: 'COMPLETED' } })) > 0;
  const now = new Date();
  await prisma.$transaction([
    prisma.act.update({ where: { id: o.act.id }, data: { confirmedAt: now } }),
    prisma.order.update({
      where: { id: o.id },
      data: {
        status: 'COMPLETED',
        paidOutAt: now,
        updates: {
          create: [
            { kind: 'ACT_CONFIRMED', text: 'Замовник підписав акт', createdAt: now },
            { kind: 'PAYOUT', text: `Майстру виплачено ${grn(o.price)}`, createdAt: new Date(now.getTime() + 1) },
          ],
        },
      },
    }),
    prisma.completedDeal.create({
      data: {
        masterId: o.masterId,
        orderId: o.id,
        title: o.description.length > 70 ? `${o.description.slice(0, 67).trimEnd()}...` : o.description,
        district: master.district,
        amount: o.price,
        paymentConfirmed: true,
        repeatClient: repeat,
        visual: `${master.category.slug}-${master._count.deals % 4}`,
        reviewRating: null,
        reviewText: null,
        completedAt: now,
      },
    }),
  ]);
  res.json(orderOut(await loadOrder(o.id, user), user));
});

// ---- Відгук після підписання акта ----
api.post('/orders/:id/review', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const { text, photos } = z
    .object({ text: z.string().trim().min(10).max(500), photos: z.array(z.string().max(3_000_000)).max(4).default([]) })
    .parse(req.body);
  const images = photos.map(parseImage);
  const o = await loadOrder(req.params.id, user);
  const st = reviewState(o);
  if (!st || !o.deal) throw new HttpError(409, 'no completed deal');
  if (!st.canWrite) throw new HttpError(409, st.text ? 'review exists' : 'too early');
  const now = new Date();
  const days = REVIEW_MIN_DAYS + Math.random() * (REVIEW_MAX_DAYS - REVIEW_MIN_DAYS);
  await prisma.order.update({
    where: { id: o.id },
    data: {
      deal: { update: { reviewText: text, reviewWrittenAt: now, reviewPublishAt: addDays(now, days), reviewPhotos: { create: images } } },
      updates: { create: { kind: 'REVIEW_WRITTEN', text: 'Замовник залишив анонімний відгук. Він зʼявиться в історії майстра із затримкою' } },
    },
  });
  res.status(201).json(orderOut(await loadOrder(o.id, user), user));
});

api.post('/orders/:id/review/show', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const o = await loadOrder(req.params.id, user);
  const st = reviewState(o);
  if (!st?.writtenAt || !st.showFrom) throw new HttpError(409, 'no review');
  if (st.published) throw new HttpError(409, 'already published');
  const now = new Date();
  if (now < st.showFrom) throw new HttpError(409, 'too early');
  await prisma.order.update({
    where: { id: o.id },
    data: {
      deal: { update: { reviewPublishAt: now } },
      updates: { create: { kind: 'REVIEW_SHOWN', text: 'Замовник сам показав відгук в історії майстра' } },
    },
  });
  res.json(orderOut(await loadOrder(o.id, user), user));
});

// ---- Результати тестування ----
api.get('/results', async (req, res) => {
  if (req.query.key !== env.RESULTS_KEY) throw new HttpError(401, 'bad key');
  res.json(await buildResults());
});

api.get('/results.csv', async (req, res) => {
  if (req.query.key !== env.RESULTS_KEY) throw new HttpError(401, 'bad key');
  const csv = resultsCsv(await buildResults());
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="trustmaster-results.csv"');
  res.send('\uFEFF' + csv);
});
