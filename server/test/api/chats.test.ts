import { beforeEach, describe, expect, it } from 'vitest';
import { api, auth, makeCustomer, resetDb, seedBasics } from '../helpers.js';

let ctx: Awaited<ReturnType<typeof seedBasics>>;
let chatId: string;

beforeEach(async () => {
  await resetDb();
  ctx = await seedBasics();
  const res = await api().post('/api/chats').set(auth(ctx.customer.token)).send({ slug: 'test-master' });
  chatId = res.body.id;
});

const send = (token: string, text: string) => api().post(`/api/chats/${chatId}/messages`).set(auth(token)).send({ text });

describe('чат до оплати', () => {
  it('замовник пише, майстер бачить непрочитане й відповідає', async () => {
    expect((await send(ctx.customer.token, 'Добрий день, коли можете прийти?')).status).toBe(201);
    const list = await api().get('/api/chats').set(auth(ctx.masterUser.token));
    expect(list.body[0]).toMatchObject({ id: chatId, unread: 1, title: 'Олена' });

    await send(ctx.masterUser.token, 'Можу в суботу о 10:00');
    const chat = await api().get(`/api/chats/${chatId}`).set(auth(ctx.customer.token));
    expect(chat.body.messages.map((m: { text: string; mine: boolean }) => [m.text, m.mine])).toEqual([
      ['Добрий день, коли можете прийти?', true],
      ['Можу в суботу о 10:00', false],
    ]);
  });

  it('повторне відкриття чату з тим самим майстром повертає той самий чат', async () => {
    const again = await api().post('/api/chats').set(auth(ctx.customer.token)).send({ slug: 'test-master' });
    expect(again.body.id).toBe(chatId);
  });

  it('контакти приховуються, порушення рахуються', async () => {
    const res = await send(ctx.masterUser.token, 'Мій номер 067 123 45 67');
    expect(res.body.message).toMatchObject({ text: 'Мій номер [контакт приховано]', masked: true });
    expect(res.body.strikes).toBe(1);
  });

  it('третє порушення закриває чат порушнику на добу, співрозмовник пише далі', async () => {
    await send(ctx.customer.token, 'Пишіть у вайбер');
    await send(ctx.customer.token, 'або в телеграм');
    const third = await send(ctx.customer.token, 'моя пошта olena@gmail.com');
    expect(third.body.blockedUntil).toBeTruthy();
    expect((await send(ctx.customer.token, 'Ще питання')).status).toBe(423);
    expect((await send(ctx.masterUser.token, 'Відповідаю тут')).status).toBe(201);
  });

  it('чужий чат недоступний, майстер не може відкрити новий', async () => {
    const stranger = await makeCustomer('Ігор Сторонній', 'igor@test.ua');
    expect((await api().get(`/api/chats/${chatId}`).set(auth(stranger.token))).status).toBe(404);
    expect((await api().post('/api/chats').set(auth(ctx.masterUser.token)).send({ slug: 'test-master' })).status).toBe(403);
  });
});
