import { beforeEach, describe, expect, it } from 'vitest';
import { api, auth, completedOrder, makeCustomer, resetDb, seedBasics } from '../helpers.js';

let ctx: Awaited<ReturnType<typeof seedBasics>>;
let petro: { token: string; id: string };

beforeEach(async () => {
  await resetDb();
  ctx = await seedBasics();
  petro = await makeCustomer('Петро Іваненко', 'petro@test.ua');
});

async function befriend() {
  const { body } = await api().get('/api/friends').set(auth(petro.token));
  return api().post(`/api/friends/invite/${body.inviteToken}/accept`).set(auth(ctx.customer.token));
}

describe('друзі', () => {
  it('додавання за посиланням-запрошенням', async () => {
    const res = await befriend();
    expect(res.status).toBe(201);
    expect(res.body.friend.name).toBe('Петро І.');
    const mine = await api().get('/api/friends').set(auth(ctx.customer.token));
    expect(mine.body.friends.map((f: { name: string }) => f.name)).toEqual(['Петро І.']);
  });

  it('власне посилання дає 409, старе після оновлення не працює', async () => {
    const { body } = await api().get('/api/friends').set(auth(petro.token));
    expect((await api().post(`/api/friends/invite/${body.inviteToken}/accept`).set(auth(petro.token))).status).toBe(409);
    await api().post('/api/friends/invite/rotate').set(auth(petro.token));
    expect((await api().get(`/api/friends/invite/${body.inviteToken}`)).status).toBe(404);
  });

  it('угоду друга видно лише після його згоди', async () => {
    await befriend();
    const orderId = await completedOrder(petro.token, ctx.masterUser.token);

    const before = await api().get('/api/friends/masters').set(auth(ctx.customer.token));
    expect(before.body).toEqual([]);

    expect((await api().post(`/api/orders/${orderId}/share`).set(auth(petro.token)).send({ share: true })).status).toBe(200);
    const after = await api().get('/api/friends/masters').set(auth(ctx.customer.token));
    expect(after.body).toEqual([{ slug: 'test-master', friends: ['Петро І.'] }]);

    const deals = await api().get('/api/friends/masters/test-master').set(auth(ctx.customer.token));
    expect(deals.body[0]).toMatchObject({ friend: 'Петро І.', amount: 10_000, review: null });
  });

  it('після видалення з друзів угоди не видно', async () => {
    await befriend();
    const orderId = await completedOrder(petro.token, ctx.masterUser.token);
    await api().post(`/api/orders/${orderId}/share`).set(auth(petro.token)).send({ share: true });
    await api().delete(`/api/friends/${petro.id}`).set(auth(ctx.customer.token));
    expect((await api().get('/api/friends/masters').set(auth(ctx.customer.token))).body).toEqual([]);
  });

  it('ділитися можна лише своєю завершеною угодою', async () => {
    const orderId = await completedOrder(petro.token, ctx.masterUser.token);
    expect((await api().post(`/api/orders/${orderId}/share`).set(auth(ctx.customer.token)).send({ share: true })).status).toBe(404);

    const held = await api()
      .post('/api/orders')
      .set(auth(petro.token))
      .send({ sessionId: 'none', masterSlug: 'test-master', description: 'Ще одна робота', price: 3_000, paymentMethod: 'PLATFORM' });
    expect((await api().post(`/api/orders/${held.body.id}/share`).set(auth(petro.token)).send({ share: true })).status).toBe(409);
  });
});
