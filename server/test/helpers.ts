import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { hashPassword, newToken } from '../src/lib/auth.js';

export const api = () => request(app);
export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

// Очищає всі таблиці тестової бази, крім журналу міграцій
export async function resetDb() {
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (rows.length) await prisma.$executeRawUnsafe(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);
}

// Мінімальні дані: категорія, майстер з акаунтом, замовник
export async function seedBasics() {
  const category = await prisma.category.create({ data: { slug: 'tile', name: 'Плитка' } });
  const master = await prisma.master.create({
    data: {
      slug: 'test-master',
      name: 'Тарас Тестовий',
      district: 'Сихів',
      categoryId: category.id,
      yearsExperience: 7,
      priceFrom: 450,
      priceUnit: 'м2',
      bio: 'Укладаю плитку',
      phoneTail: '42',
      joinedAt: new Date('2024-01-01'),
    },
  });
  const masterUser = await prisma.user.create({
    data: { role: 'MASTER', name: 'Тарас Тестовий', email: 'taras@test.ua', passwordHash: hashPassword('secret12'), token: newToken(), masterId: master.id },
  });
  const customer = await makeCustomer('Олена Петренко', 'olena@test.ua');
  return { category, master, masterUser, customer };
}

export async function makeCustomer(name: string, email: string) {
  const res = await api().post('/api/auth/register').send({ name, email, password: 'secret12' });
  if (res.status !== 201) throw new Error(`register failed: ${res.status}`);
  return { token: res.body.token as string, id: res.body.user.id as string };
}

// Замовлення через платформу, пройдене до підписаного акта
export async function completedOrder(customerToken: string, masterToken: string, price = 10_000) {
  const created = await api()
    .post('/api/orders')
    .set(auth(customerToken))
    .send({ sessionId: 'none', masterSlug: 'test-master', description: 'Плитка у ванній', price, paymentMethod: 'PLATFORM' });
  const id = created.body.id as string;
  await api().post(`/api/orders/${id}/ready`).set(auth(masterToken));
  await api()
    .post(`/api/orders/${id}/act`)
    .set(auth(masterToken))
    .send({ worksDone: 'Поклав плитку на стіни й підлогу', warrantyMonths: 12 });
  await api().post(`/api/orders/${id}/act/confirm`).set(auth(customerToken));
  return id;
}
