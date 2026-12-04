import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/lib/prisma.js';
import { api, auth, completedOrder, makeCustomer, resetDb, seedBasics } from '../helpers.js';

let ctx: Awaited<ReturnType<typeof seedBasics>>;

beforeEach(async () => {
  await resetDb();
  ctx = await seedBasics();
});

describe('health і акаунти', () => {
  it('health бачить базу', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
  });

  it('реєстрація, вхід і /auth/me', async () => {
    const login = await api().post('/api/auth/login').send({ email: 'OLENA@test.ua', password: 'secret12' });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ role: 'CUSTOMER', name: 'Олена Петренко' });
    const me = await api().get('/api/auth/me').set(auth(login.body.token));
    expect(me.body.email).toBe('olena@test.ua');
  });

  it('повторна пошта дає 409, хибний пароль 401, без токена 401', async () => {
    const dup = await api().post('/api/auth/register').send({ name: 'Інша', email: 'olena@test.ua', password: 'secret12' });
    expect(dup.status).toBe(409);
    const bad = await api().post('/api/auth/login').send({ email: 'olena@test.ua', password: 'wrong123' });
    expect(bad.status).toBe(401);
    expect((await api().get('/api/auth/me')).status).toBe(401);
  });

  it('некоректні дані дають 400', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'О', email: 'not-mail', password: '1' });
    expect(res.status).toBe(400);
  });
});

describe('безпечна угода', () => {
  it('оплата через платформу: +5%, кошти утримуються', async () => {
    const res = await api()
      .post('/api/orders')
      .set(auth(ctx.customer.token))
      .send({ sessionId: 'none', masterSlug: 'test-master', description: 'Плитка у ванній', price: 10_000, paymentMethod: 'PLATFORM' });
    expect(res.status).toBe(201);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(order).toMatchObject({ status: 'HELD', price: 10_000, serviceFee: 500, total: 10_500 });
  });

  it('напряму з майстром: без збору, телефон відкрито', async () => {
    const res = await api()
      .post('/api/orders')
      .set(auth(ctx.customer.token))
      .send({ sessionId: 'none', masterSlug: 'test-master', description: 'Плитка у ванній', price: 10_000, paymentMethod: 'DIRECT' });
    const order = await api().get(`/api/orders/${res.body.id}`).set(auth(ctx.customer.token));
    expect(order.body).toMatchObject({ status: 'DIRECT', serviceFee: 0, total: 10_000, phone: '0XX XXX XX 42' });
  });

  it('повний цикл: готовність, акт, підпис, виплата й угода в історії майстра', async () => {
    const id = await completedOrder(ctx.customer.token, ctx.masterUser.token);
    const order = await api().get(`/api/orders/${id}`).set(auth(ctx.customer.token));
    expect(order.body.status).toBe('COMPLETED');
    expect(order.body.act.confirmedAt).toBeTruthy();
    expect(order.body.updates.map((u: { kind: string }) => u.kind)).toEqual([
      'CREATED',
      'PAID',
      'READY',
      'ACT_SUBMITTED',
      'ACT_CONFIRMED',
      'PAYOUT',
    ]);
    // відгук ще не можна: лише через 7 днів після акта
    expect(order.body.review.canWrite).toBe(false);

    const master = await api().get('/api/masters/test-master');
    expect(master.body.stats).toMatchObject({ dealsTotal: 1, dealsConfirmed: 1 });
  });

  it('акт можна повернути з коментарем, і робота знову в процесі', async () => {
    const created = await api()
      .post('/api/orders')
      .set(auth(ctx.customer.token))
      .send({ sessionId: 'none', masterSlug: 'test-master', description: 'Плитка у ванній', price: 5_000, paymentMethod: 'PLATFORM' });
    const id = created.body.id;
    await api().post(`/api/orders/${id}/ready`).set(auth(ctx.masterUser.token));
    await api().post(`/api/orders/${id}/act`).set(auth(ctx.masterUser.token)).send({ worksDone: 'Поклав плитку на підлогу', warrantyMonths: 6 });
    const ret = await api().post(`/api/orders/${id}/act/return`).set(auth(ctx.customer.token)).send({ comment: 'Нерівний шов біля дверей' });
    expect(ret.body.status).toBe('IN_PROGRESS');
  });

  it('не можна перескочити крок: підпис без акта дає 409', async () => {
    const created = await api()
      .post('/api/orders')
      .set(auth(ctx.customer.token))
      .send({ sessionId: 'none', masterSlug: 'test-master', description: 'Плитка у ванній', price: 5_000, paymentMethod: 'PLATFORM' });
    const res = await api().post(`/api/orders/${created.body.id}/act/confirm`).set(auth(ctx.customer.token));
    expect(res.status).toBe(409);
  });

  it('чуже замовлення не видно, а замовник не може діяти за майстра', async () => {
    const id = await completedOrder(ctx.customer.token, ctx.masterUser.token);
    const stranger = await makeCustomer('Ігор Сторонній', 'igor@test.ua');
    expect((await api().get(`/api/orders/${id}`).set(auth(stranger.token))).status).toBe(404);
    expect((await api().post(`/api/orders/${id}/ready`).set(auth(ctx.customer.token))).status).toBe(403);
  });

  it('результати тестування лише з ключем', async () => {
    expect((await api().get('/api/results?key=wrong')).status).toBe(401);
    expect((await api().get('/api/results?key=test-results-key')).status).toBe(200);
  });
});
