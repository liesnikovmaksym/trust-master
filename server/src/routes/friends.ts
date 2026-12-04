import { Router } from 'express';
import { z } from 'zod';
import type { User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http.js';
import { currentUser, newToken, requireUser } from '../lib/auth.js';
import { reviewVisible } from '../services/masters.js';

// Друзі замовника. Правила:
// - у друзі додають лише за особистим посиланням-запрошенням, пошуку людей за іменем немає;
// - друзі бачать угоду лише тоді, коли її власник сам увімкнув "Показувати друзям";
// - зараховуються тільки угоди, оплачені через платформу й закриті підписаним актом;
// - відгук друга видно лише після його публікації за загальним правилом (2-4 тижні), і тільки друзям з іменем.
export const friends = Router();

// Друзям показуємо імʼя та першу літеру прізвища
export const shortName = (name: string) => {
  const [first, last] = name.split(' ');
  return last ? `${first} ${last[0]}.` : first;
};

const pair = (a: string, b: string) => (a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a });

export async function friendIds(userId: string) {
  const rows = await prisma.friendship.findMany({ where: { OR: [{ userAId: userId }, { userBId: userId }] } });
  return rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
}

async function ensureInvite(u: User) {
  if (u.inviteToken) return u.inviteToken;
  const t = newToken().slice(0, 20);
  await prisma.user.update({ where: { id: u.id }, data: { inviteToken: t } });
  return t;
}

// Угоди друзів, які вони дозволили показувати: оплачені через платформу, акт підписано
async function sharedDeals(userId: string, masterSlug?: string) {
  const ids = await friendIds(userId);
  if (!ids.length) return [];
  return prisma.order.findMany({
    where: {
      customerId: { in: ids },
      shareWithFriends: true,
      status: 'COMPLETED',
      paymentMethod: 'PLATFORM',
      act: { confirmedAt: { not: null } },
      ...(masterSlug ? { master: { slug: masterSlug } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      customer: { select: { id: true, name: true } },
      master: { select: { slug: true } },
      act: { select: { confirmedAt: true } },
      deal: { include: { reviewPhotos: { select: { id: true } } } },
    },
  });
}

friends.get('/friends', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const token = await ensureInvite(user);
  const rows = await prisma.friendship.findMany({
    where: { OR: [{ userAId: user.id }, { userBId: user.id }] },
    orderBy: { createdAt: 'desc' },
    include: { userA: { select: { id: true, name: true } }, userB: { select: { id: true, name: true } } },
  });
  const myDeals = await prisma.order.findMany({
    where: { customerId: user.id, status: 'COMPLETED', paymentMethod: 'PLATFORM' },
    orderBy: { createdAt: 'desc' },
    include: { master: { select: { name: true, slug: true } }, act: { select: { confirmedAt: true } }, deal: true },
  });
  const now = new Date();
  res.json({
    inviteToken: token,
    friends: rows.map((r) => {
      const f = r.userAId === user.id ? r.userB : r.userA;
      return { id: f.id, name: shortName(f.name), since: r.createdAt };
    }),
    myDeals: myDeals.map((o) => ({
      id: o.id,
      number: o.number,
      title: o.description,
      master: o.master,
      confirmedAt: o.act?.confirmedAt ?? null,
      share: o.shareWithFriends,
      review: !o.deal?.reviewText ? 'none' : reviewVisible(o.deal, now) ? 'published' : 'waiting',
    })),
  });
});

// Нове посилання: старе перестає працювати (якщо його переслали не тій людині)
friends.post('/friends/invite/rotate', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const t = newToken().slice(0, 20);
  await prisma.user.update({ where: { id: user.id }, data: { inviteToken: t } });
  res.json({ inviteToken: t });
});

friends.get('/friends/invite/:token', async (req, res) => {
  const inviter = await prisma.user.findUnique({ where: { inviteToken: req.params.token } });
  if (!inviter || inviter.role !== 'CUSTOMER') throw new HttpError(404, 'invite not found');
  const me = await currentUser(req);
  const already = me ? !!(await prisma.friendship.findUnique({ where: { userAId_userBId: pair(me.id, inviter.id) } })) : false;
  res.json({ inviter: shortName(inviter.name), self: me?.id === inviter.id, alreadyFriends: already });
});

friends.post('/friends/invite/:token/accept', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const inviter = await prisma.user.findUnique({ where: { inviteToken: req.params.token } });
  if (!inviter || inviter.role !== 'CUSTOMER') throw new HttpError(404, 'invite not found');
  if (inviter.id === user.id) throw new HttpError(409, 'own invite');
  const key = pair(user.id, inviter.id);
  await prisma.friendship.upsert({ where: { userAId_userBId: key }, create: key, update: {} });
  res.status(201).json({ friend: { id: inviter.id, name: shortName(inviter.name) } });
});

friends.delete('/friends/:id', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  await prisma.friendship.deleteMany({ where: pair(user.id, req.params.id) });
  res.status(204).end();
});

// Згода показати угоду друзям. Лише власник, лише оплачена через платформу й закрита актом.
friends.post('/orders/:id/share', async (req, res) => {
  const user = await requireUser(req, 'CUSTOMER');
  const { share } = z.object({ share: z.boolean() }).parse(req.body);
  const o = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!o || o.customerId !== user.id) throw new HttpError(404, 'order not found');
  if (o.status !== 'COMPLETED' || o.paymentMethod !== 'PLATFORM') throw new HttpError(409, 'only completed platform deals');
  await prisma.order.update({ where: { id: o.id }, data: { shareWithFriends: share } });
  res.json({ share });
});

// Для каталогу: яких майстрів рекомендують друзі
friends.get('/friends/masters', async (req, res) => {
  const user = await currentUser(req);
  if (!user || user.role !== 'CUSTOMER') return res.json([]);
  const deals = await sharedDeals(user.id);
  const by = new Map<string, Set<string>>();
  for (const d of deals) {
    const set = by.get(d.master.slug) ?? new Set();
    set.add(shortName(d.customer!.name));
    by.set(d.master.slug, set);
  }
  res.json([...by].map(([slug, names]) => ({ slug, friends: [...names] })));
});

// Для профілю майстра: угоди друзів з цим майстром і їхні опубліковані відгуки
friends.get('/friends/masters/:slug', async (req, res) => {
  const user = await currentUser(req);
  if (!user || user.role !== 'CUSTOMER') return res.json([]);
  const now = new Date();
  const deals = await sharedDeals(user.id, req.params.slug);
  res.json(
    deals.map((o) => ({
      orderId: o.id,
      friend: shortName(o.customer!.name),
      title: o.description,
      amount: o.price,
      confirmedAt: o.act?.confirmedAt,
      review:
        o.deal && reviewVisible(o.deal, now) ? { text: o.deal.reviewText!, photos: o.deal.reviewPhotos.map((p) => p.id) } : null,
    })),
  );
});
