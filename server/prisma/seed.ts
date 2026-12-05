import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const prisma = new PrismaClient();

// Демонстраційні дані POC. Імена, відгуки та угоди вигадані.
const categories = [
  { slug: 'tile', name: 'Плитка', sort: 1 },
  { slug: 'plumbing', name: 'Сантехніка', sort: 2 },
  { slug: 'electric', name: 'Електрика', sort: 3 },
  { slug: 'paint', name: 'Малярні роботи', sort: 4 },
  { slug: 'floor', name: 'Ламінат і підлога', sort: 5 },
  { slug: 'drywall', name: 'Гіпсокартон', sort: 6 },
];

type DealSeed = [title: string, district: string, amount: number, confirmed: boolean, daysAgo: number, rating?: number, review?: string | null, repeat?: boolean];

interface MasterSeed {
  slug: string; name: string; district: string; cat: string; verified?: boolean;
  star?: number; ext?: number; years: number; priceFrom: number; unit: string;
  bio: string; resp: number; tail: string; joinedDaysAgo: number; deals: DealSeed[];
}

const masters: MasterSeed[] = [
  // ---- Плитка: чотири різні профілі для перевірки гіпотези ----
  {
    slug: 'ihor-savchuk', name: 'Ігор Савчук', district: 'Оболонь', cat: 'tile',
    star: 4.9, ext: 127, years: 12, priceFrom: 650, unit: 'м²', resp: 1, tail: '17', joinedDaysAgo: 20,
    bio: 'Укладаю плитку й керамограніт у ванних і кухнях. Великий формат, затирка епоксидкою, гідроізоляція.',
    deals: [],
  },
  {
    slug: 'oleksandr-tkachuk', name: 'Олександр Ткачук', district: 'Дарниця', cat: 'tile',
    star: 4.6, ext: 18, years: 8, priceFrom: 600, unit: 'м²', resp: 2, tail: '42', joinedDaysAgo: 410,
    bio: 'Ванні кімнати під ключ: демонтаж, вирівнювання, гідроізоляція, плитка. Працюю з напарником.',
    deals: [
      ['Ванна кімната 4,5 м², плитка 30×60', 'Дарниця', 16800, true, 12, 5, 'Шви рівні, все прибрали за собою. Акт підписали в той же день.'],
      ['Фартух на кухні, кабанчик', 'Позняки', 6200, true, 35, 5, 'Зробив за один день, як і домовлялись.'],
      ['Санвузол 2,8 м², підлога і стіни', 'Харківський масив', 12400, true, 58, 4, 'Затягнули на два дні через матеріал, але якість добра.', true],
      ['Ванна 5 м², керамограніт', 'Березняки', 18900, true, 81, 5, 'Порадив кращу гідроізоляцію, хоча це не входило в кошторис.'],
      ['Душова зона з трапом', 'Дарниця', 14300, true, 104, 5, 'Трап і ухил зроблені правильно, вода не стоїть.'],
      ['Плитка на балконі', 'Осокорки', 7800, true, 133, 4, 'Взяв морозостійку плитку і клей, як для вулиці. Терміни зсунулись на день.'],
      ['Ванна кімната 3,9 м²', 'Позняки', 15100, true, 160, 5, 'Другий раз наймаю, все так само акуратно.', true],
      ['Підлога в коридорі, керамограніт', 'Дарниця', 9600, true, 188, 5, null],
      ['Ванна 6 м², великий формат 60×120', 'Лівобережна', 24500, true, 215, 5, 'Великі плити поклав без перепадів.'],
      ['Кухонний фартух', 'Березняки', 5400, true, 240, 4, 'Добре, але хотілося б швидшої відповіді в чаті.'],
      ['Санвузол під ключ', 'Харківський масив', 13700, true, 268, 5, 'Все за кошторисом, без доплат.'],
      ['Ванна 4 м²', 'Дарниця', 15900, true, 296, 5, 'Розклав плитку так, що підрізки біля дверей не видно. Рекомендую.'],
      ['Плитка в передпокої', 'Осокорки', 8100, true, 322, 5, 'Два дні роботи, після себе вимив підлогу. Беру вже вдруге.', true],
      ['Ванна 5,2 м², мозаїка в ніші', 'Позняки', 19800, true, 350, 5, 'Мозаїка в ніші вийшла дуже акуратно.'],
    ],
  },
  {
    slug: 'vitalii-melnyk', name: 'Віталій Мельник', district: 'Святошин', cat: 'tile',
    star: 4.7, ext: 41, years: 10, priceFrom: 550, unit: 'м²', resp: 3, tail: '08', joinedDaysAgo: 300,
    bio: 'Плитка, керамограніт, вирівнювання стін. Роблю швидко, можу почати цього тижня.',
    deals: [
      ['Ванна кімната 4 м²', 'Святошин', 14500, true, 30, 4, 'Зроблено, але довелося нагадувати про прибирання.'],
      ['Кухонний фартух', 'Борщагівка', 5900, false, 52],
      ['Санвузол 3 м²', 'Академмістечко', 11000, false, 77],
      ['Підлога на кухні', 'Святошин', 8700, false, 99],
      ['Ванна 5 м²', 'Нивки', 17200, true, 126, 4, 'Загалом добре, одна плитка з відколом, замінив.'],
      ['Балкон, плитка на підлогу', 'Борщагівка', 6400, false, 150],
      ['Ванна кімната під ключ', 'Святошин', 21000, false, 181],
      ['Душова кабіна з плитки', 'Академмістечко', 12300, false, 207],
      ['Передпокій', 'Нивки', 7500, false, 233],
    ],
  },
  {
    slug: 'roman-kravets', name: 'Роман Кравець', district: 'Голосіїв', cat: 'tile',
    star: undefined, ext: 0, years: 3, priceFrom: 500, unit: 'м²', resp: 1, tail: '63', joinedDaysAgo: 45,
    bio: 'Нещодавно на платформі. Плитка у ванних і на кухнях, акуратно й без поспіху.',
    deals: [
      ['Кухонний фартух, плитка 10×20', 'Голосіїв', 4800, true, 18, 5, 'Молодий майстр, але дуже уважний до дрібниць.'],
    ],
  },
  // ---- Інші категорії ----
  {
    slug: 'andrii-bondar', name: 'Андрій Бондар', district: 'Поділ', cat: 'plumbing',
    star: 4.8, ext: 22, years: 15, priceFrom: 450, unit: 'виклик', resp: 1, tail: '25', joinedDaysAgo: 380,
    bio: 'Розводка труб, заміна стояків, встановлення сантехніки й бойлерів.',
    deals: [
      ['Заміна стояка і розводка у ванній', 'Поділ', 9800, true, 9, 5, 'Приїхав вчасно, все пояснив.'],
      ['Встановлення бойлера', 'Шулявка', 2600, true, 40, 5, 'Встановив за дві години, показав, як зливати воду і де запобіжний клапан.'],
      ['Інсталяція і підвісний унітаз', 'Лук\'янівка', 4300, true, 71, 4, 'Інсталяція стоїть рівно, не хитається. Мінус: приїхав на годину пізніше.'],
      ['Розводка кухні', 'Поділ', 5200, false, 120],
      ['Заміна змішувачів', 'Шулявка', 1500, true, 160, 5, 'Вже вдруге звертаюсь. Поміняв обидва змішувачі й підтягнув сифон без доплати.', true],
    ],
  },
  {
    slug: 'serhii-lytvyn', name: 'Сергій Литвин', district: 'Печерськ', cat: 'electric',
    star: 4.8, ext: 9, years: 11, priceFrom: 400, unit: 'точка', resp: 2, tail: '91', joinedDaysAgo: 260,
    bio: 'Електропроводка в квартирах, щитки, освітлення. Працюю за проєктом і з актом.',
    deals: [
      ['Заміна проводки в однокімнатній', 'Печерськ', 28500, true, 21, 5, 'Склав схему, все підписано в щитку.'],
      ['Новий щиток і автомати', 'Звіринець', 7400, true, 63, 5, 'Кожен автомат підписав, у щитку порядок. Залишив схему груп.'],
      ['Точкове освітлення у вітальні', 'Печерськ', 5600, true, 110, 4, 'Добре, трохи затягнули з початком.'],
      ['Розетки на кухні', 'Липки', 3200, true, 170, 5, 'Шість розеток над стільницею, окрема лінія під духовку. Пил за собою прибрав.'],
    ],
  },
  {
    slug: 'olha-hrytsenko', name: 'Ольга Гриценко', district: 'Соломʼянка', cat: 'paint',
    star: 4.9, ext: 33, years: 9, priceFrom: 180, unit: 'м²', resp: 2, tail: '54', joinedDaysAgo: 330,
    bio: 'Шпаклювання, фарбування стін і стель, декоративна штукатурка.',
    deals: [
      ['Фарбування двокімнатної квартири', 'Соломʼянка', 26000, true, 14, 5, 'Ідеальні стіни, ніяких розводів.'],
      ['Декоративна штукатурка в коридорі', 'Чоколівка', 9800, true, 66, 5, 'Перед роботою зробила пробний шматок, щоб я обрала фактуру. Вийшло дуже гарно.'],
      ['Стелі в трьох кімнатах', 'Соломʼянка', 12600, false, 118],
      ['Дитяча кімната', 'Відрадний', 7200, true, 175, 5, 'Підібрала безпечну фарбу без запаху, закінчила на день раніше.', true],
    ],
  },
  {
    slug: 'dmytro-koval', name: 'Дмитро Коваль', district: 'Троєщина', cat: 'floor',
    star: 4.5, ext: 14, years: 6, priceFrom: 220, unit: 'м²', resp: 4, tail: '33', joinedDaysAgo: 200,
    bio: 'Ламінат, вінілова підлога, плінтуси, вирівнювання стяжки.',
    deals: [
      ['Ламінат у двох кімнатах, 38 м²', 'Троєщина', 11400, true, 25, 4, 'Добре, але плінтуси довелося доробляти.'],
      ['Вініл на кухні', 'Виноградар', 6300, true, 90, 5, 'Вирівняв основу перед вінілом, тепер стики не видно. Все чисто.'],
      ['Ламінат у спальні', 'Троєщина', 5100, false, 140],
    ],
  },
  {
    slug: 'mykola-shevchuk', name: 'Микола Шевчук', district: 'Виноградар', cat: 'drywall',
    star: 4.7, ext: 19, years: 13, priceFrom: 350, unit: 'м²', resp: 3, tail: '76', joinedDaysAgo: 280,
    bio: 'Перегородки, підвісні стелі, ніші під підсвітку.',
    deals: [
      ['Перегородка з дверним прорізом', 'Виноградар', 8900, true, 33, 5, 'Рівно, міцно, без тріщин.'],
      ['Дворівнева стеля з підсвіткою', 'Мінський масив', 15700, true, 95, 4, 'Гарно, трохи пилу лишилось.'],
      ['Короб під інсталяцію', 'Виноградар', 3400, true, 150, 5, 'Короб з вологостійкого гіпсокартону, лишив ревізійний люк, як просили.'],
    ],
  },
  {
    slug: 'yurii-polishchuk', name: 'Юрій Поліщук', district: 'Оболонь', cat: 'plumbing',
    star: 4.9, ext: 64, years: 7, priceFrom: 400, unit: 'виклик', resp: 1, tail: '12', joinedDaysAgo: 30,
    bio: 'Сантехнічні роботи будь-якої складності, термінові виклики.',
    deals: [],
  },
  {
    slug: 'taras-moroz', name: 'Тарас Мороз', district: 'Лівобережна', cat: 'electric',
    star: 4.6, ext: 11, years: 5, priceFrom: 350, unit: 'точка', resp: 2, tail: '48', joinedDaysAgo: 150,
    bio: 'Розетки, вимикачі, освітлення, підключення техніки.',
    deals: [
      ['Підключення варильної поверхні', 'Лівобережна', 1200, true, 20, 5, 'Перевірив переріз кабелю й поставив окремий автомат, бо старий не витримав би.'],
      ['Освітлення у ванній', 'Русанівка', 2900, true, 85, 4, 'Вологозахищені світильники стоять рівно. Один довелося перевішувати, бо зміщений.'],
    ],
  },
  {
    slug: 'nataliia-savenko', name: 'Наталія Савенко', district: 'Теремки', cat: 'paint',
    star: 4.8, ext: 27, years: 6, priceFrom: 160, unit: 'м²', resp: 3, tail: '29', joinedDaysAgo: 190,
    bio: 'Фарбування, шпалери, дрібний косметичний ремонт.',
    deals: [
      ['Шпалери у вітальні', 'Теремки', 6800, true, 28, 5, 'Стики не видно зовсім.'],
      ['Фарбування кухні', 'Голосіїв', 4100, false, 100],
      ['Косметичний ремонт кімнати', 'Теремки', 14200, true, 160, 5, 'Все як домовлялись.'],
    ],
  },
];

const visualFor: Record<string, string> = {
  tile: 'tile', plumbing: 'plumbing', electric: 'electric', paint: 'paint', floor: 'floor', drywall: 'drywall',
};

const day = 24 * 60 * 60 * 1000;

// Фото до і після для демо-угод: справжні фото ремонтів з Wikimedia Commons (ліцензії й автори в demo-photos/CREDITS.md).
// Це не фото робіт цих майстрів: вони лише показують, як виглядає угода з фотозвітом.
const photoDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'demo-photos');
const photoPool = (cat: string, phase: 'before' | 'after') =>
  fs.existsSync(photoDir) ? fs.readdirSync(photoDir).filter((f) => f.startsWith(`${cat}-${phase}-`) && f.endsWith('.jpg')).sort() : [];
const readPhoto = (file: string) => ({ mime: 'image/jpeg', data: fs.readFileSync(path.join(photoDir, file)) });
// фото для етапу: по черзі з пулу категорії, щоб сусідні угоди не повторювались
let photoTurn = 0;
const stagePhoto = (cat: string, phase: 'BEFORE' | 'AFTER', turn = photoTurn++) => {
  const list = photoPool(cat, phase === 'BEFORE' ? 'before' : 'after');
  return list.length ? [{ phase, ...readPhoto(list[turn % list.length]) }] : [];
};

// Текст акта за категорією робіт
const actFor: Record<string, { steps: string[]; materials: string; warranty: number }> = {
  tile: { steps: ['Демонтаж старого покриття', 'Вирівнювання й гідроізоляція основи', 'Укладання плитки, затирка швів'], materials: 'Клей Ceresit CM 17, затирка Mapei Ultracolor, гідроізоляція Ceresit CL 51', warranty: 12 },
  plumbing: { steps: ['Перекриття води, демонтаж старого обладнання', 'Монтаж труб і з’єднань', 'Встановлення обладнання, перевірка тиском'], materials: 'Труби PPR, фітинги, крани кульові', warranty: 12 },
  electric: { steps: ['Знеструмлення, перевірка наявної лінії', 'Прокладання кабелю, монтаж автоматів і точок', 'Вимірювання опору ізоляції, підключення'], materials: 'Кабель ВВГнг 3×2,5, автомати, підрозетники', warranty: 24 },
  paint: { steps: ['Захист підлоги й меблів, ремонт тріщин', 'Шпаклювання й шліфування', 'Грунтування, фарбування у два шари'], materials: 'Шпаклівка Knauf, грунт глибокого проникнення, фарба Caparol', warranty: 6 },
  floor: { steps: ['Перевірка й вирівнювання основи', 'Підкладка й укладання покриття', 'Монтаж плінтусів і порогів'], materials: 'Підкладка 3 мм, плінтус МДФ, пороги', warranty: 12 },
  drywall: { steps: ['Розмітка й монтаж металевого каркаса', 'Обшивка гіпсокартоном', 'Армування швів, шпаклювання'], materials: 'Профіль CD/UD, гіпсокартон Knauf, стрічка армувальна', warranty: 12 },
};

// Анонімні замовники демо-угод: у профілі майстра не показуються, у кабінеті майстра видно лише імʼя
const pastCustomers = ['Ірина', 'Василь', 'Марина', 'Олег', 'Тетяна', 'Богдан', 'Людмила', 'Павло'];
const now = Date.now();

// Демо-акаунти: два замовники і по акаунту на кожного майстра. Пароль у всіх demo1234.
const DEMO_PASSWORD = 'demo1234';
const hash = (pw: string) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 32).toString('hex')}`;
};
const token = () => randomBytes(24).toString('hex');
const customers = [
  { name: 'Олена Коваленко', email: 'olena@demo.ua' },
  { name: 'Петро Іваненко', email: 'petro@demo.ua' },
];

// Два готові замовлення Олени для показу відгуку: в одному писати вже можна, в іншому відгук написано й чекає публікації.
const grn = (n: number) => `${new Intl.NumberFormat('uk-UA').format(n)} грн`;
const demoOrders = [
  {
    master: 'vitalii-melnyk', description: 'Плитка в коридорі, заміна підрізки біля порогу', area: 6, price: 7800, signedDaysAgo: 10,
    stages: ['Зняв стару плитку біля порогу, вирівняв основу', 'Поклав нову плитку, затер шви в тон'],
    act: { worksDone: 'Демонтаж старої плитки біля порогу\nВирівнювання основи\nУкладання плитки 6 м2, затирка швів', materials: 'Клей Ceresit CM 11, затирка Mapei Ultracolor', warrantyMonths: 12 },
    review: null,
  },
  {
    master: 'nataliia-savenko', description: 'Пофарбувати стіни у спальні, зашпаклювати тріщини', area: 32, price: 9600, signedDaysAgo: 25,
    stages: ['Зашпаклювала тріщини над вікном, зашліфувала', 'Загрунтувала і пофарбувала стіни у два шари'],
    act: { worksDone: 'Шпаклювання тріщин над вікном\nГрунтування стін\nФарбування у два шари, 32 м2', materials: 'Шпаклівка Knauf, фарба Caparol, грунт', warrantyMonths: 6 },
    review: { text: 'Тріщини над вікном зашпаклювала так, що їх не видно. Після себе прибрала, плівку з підлоги забрала.', writtenDaysAgo: 17, publishInDays: 8 },
  },
];

type DemoOrder = (typeof demoOrders)[number];

async function seedDemoOrders() {
  await createDemoOrders('olena@demo.ua', demoOrders);
}

// Готові угоди замовника. share: угоди одразу дозволено показувати друзям.
async function createDemoOrders(email: string, list: DemoOrder[], share = false) {
  const olena = await prisma.user.findUniqueOrThrow({ where: { email } });
  const titles = list.map((o) => o.description);
  // угода при видаленні замовлення лишилася б без привʼязки, тож прибираємо її окремо
  await prisma.completedDeal.deleteMany({ where: { title: { in: titles }, OR: [{ orderId: null }, { order: { customerId: olena.id } }] } });
  await prisma.order.deleteMany({ where: { customerId: olena.id, description: { in: titles } } });
  const session = await prisma.testSession.create({ data: { seed: 0, userAgent: 'seed' } });
  for (const d of list) {
    const m = await prisma.master.findUniqueOrThrow({ where: { slug: d.master }, include: { category: true, _count: { select: { deals: true } } } });
    const fee = Math.min(Math.round(d.price * 0.05), 5000);
    const signed = new Date(now - d.signedDaysAgo * day);
    const at = (h: number) => new Date(signed.getTime() - h * 3_600_000); // години до підпису
    await prisma.order.create({
      data: {
        sessionId: session.id, customerId: olena.id, masterId: m.id, description: d.description, area: d.area,
        price: d.price, serviceFee: fee, total: d.price + fee, paymentMethod: 'PLATFORM', status: 'COMPLETED', shareWithFriends: share,
        createdAt: at(96), paidOutAt: signed,
        updates: {
          create: [
            { kind: 'CREATED', createdAt: at(96) },
            { kind: 'PAID', text: `Оплачено ${grn(d.price + fee)}, кошти утримуються до підписання акта`, createdAt: at(95.9) },
            { kind: 'READY', text: 'Майстер підтвердив готовність приступити до роботи', createdAt: at(90) },
            ...d.stages.map((text, i) => ({
              kind: 'STAGE' as const, text, createdAt: at(60 - i * 30),
              // перший етап з фото до, останній з фото після
              photos: { create: [...(i === 0 ? stagePhoto(m.category.slug, 'BEFORE') : []), ...(i === d.stages.length - 1 ? stagePhoto(m.category.slug, 'AFTER') : [])] },
            })),
            { kind: 'ACT_SUBMITTED', text: 'Майстер завершив роботу і надіслав акт виконаних робіт', createdAt: at(4) },
            { kind: 'ACT_CONFIRMED', text: 'Замовник підписав акт', createdAt: signed },
            { kind: 'PAYOUT', text: `Майстру виплачено ${grn(d.price)}`, createdAt: new Date(signed.getTime() + 1000) },
            ...(d.review
              ? [{ kind: 'REVIEW_WRITTEN' as const, text: 'Замовник залишив анонімний відгук. Він зʼявиться в історії майстра із затримкою', createdAt: new Date(now - d.review.writtenDaysAgo * day) }]
              : []),
          ],
        },
        act: { create: { ...d.act, area: d.area, amount: d.price, submittedAt: at(4), confirmedAt: signed } },
        deal: {
          create: {
            masterId: m.id, title: d.description, district: m.district, amount: d.price, paymentConfirmed: true,
            visual: `${visualFor[m.category.slug]}-${m._count.deals % 4}`, completedAt: signed,
            reviewText: d.review?.text ?? null,
            reviewWrittenAt: d.review ? new Date(now - d.review.writtenDaysAgo * day) : null,
            reviewPublishAt: d.review ? new Date(now + d.review.publishInDays * day) : null,
          },
        },
      },
    });
  }
  console.log(`seed: ${list.length} completed orders for ${email}`);
}

// Демо друзів: Петро в друзях Олени і дозволив показувати дві свої угоди.
// Не запускається повним сідом, щоб не впливати на тест гіпотези: npx tsx prisma/seed.ts --friends-demo
const petroOrders: DemoOrder[] = [
  {
    master: 'roman-kravets', description: 'Плитка у ванній 3,8 м², стіни й підлога', area: 12, price: 14500, signedDaysAgo: 40,
    stages: ['Демонтаж старої плитки, гідроізоляція підлоги', 'Плитка на стіни й підлогу, затирка'],
    act: { worksDone: 'Демонтаж старої плитки\nГідроізоляція підлоги\nУкладання плитки на стіни й підлогу, 12 м2', materials: 'Клей Ceresit CM 17, гідроізоляція Ceresit CL 51', warrantyMonths: 12 },
    review: { text: 'Роман молодий, але дуже уважний: перед роботою показав, як ляже плитка, і переклав один ряд, коли мені не сподобалось. Все в строк.', writtenDaysAgo: 32, publishInDays: -12 },
  },
  {
    master: 'oleksandr-tkachuk', description: 'Кухонний фартух, плитка 10×30', area: 3, price: 5200, signedDaysAgo: 6,
    stages: ['Підготував стіну, поклав плитку й затер шви'],
    act: { worksDone: 'Підготовка стіни\nУкладання плитки 3 м2, затирка', materials: 'Клей Ceresit CM 11', warrantyMonths: 12 },
    review: null,
  },
];

async function seedFriendsDemo() {
  await createDemoOrders('petro@demo.ua', petroOrders, true);
  const [a, b] = await Promise.all(['olena@demo.ua', 'petro@demo.ua'].map((email) => prisma.user.findUniqueOrThrow({ where: { email } })));
  const key = a.id < b.id ? { userAId: a.id, userBId: b.id } : { userAId: b.id, userBId: a.id };
  await prisma.friendship.upsert({ where: { userAId_userBId: key }, create: key, update: {} });
  console.log('seed: olena@demo.ua and petro@demo.ua are friends');
}

// Історія майстра. Угода, підтверджена оплатою, проходить увесь цикл: оплата, етапи з фото, акт, виплата.
// Угода без підтвердження (розрахунок офлайн) лишається просто записом, без фото й акта.
async function seedMasterDeals(masterId: string, m: MasterSeed, sessionId: string, customerIds: string[]) {
  const tpl = actFor[m.cat];
  for (const [i, [title, district, amount, confirmed, daysAgo, rating, review, repeat]] of m.deals.entries()) {
    const signed = new Date(now - daysAgo * day);
    const deal = {
      masterId, title, district, amount, paymentConfirmed: confirmed, repeatClient: repeat ?? false,
      visual: `${visualFor[m.cat]}-${i % 4}`,
      reviewRating: confirmed ? rating ?? null : null,
      reviewText: confirmed ? review ?? null : null,
      completedAt: signed,
    };
    if (!confirmed) {
      await prisma.completedDeal.create({ data: deal });
      continue;
    }
    const at = (h: number) => new Date(signed.getTime() - h * 3_600_000);
    const fee = Math.min(Math.round(amount * 0.05), 5000);
    const turn = photoTurn++;
    await prisma.order.create({
      data: {
        sessionId, masterId, customerId: customerIds[turn % customerIds.length], description: title,
        price: amount, serviceFee: fee, total: amount + fee, paymentMethod: 'PLATFORM', status: 'COMPLETED',
        createdAt: at(120), paidOutAt: signed,
        updates: {
          create: [
            { kind: 'CREATED', createdAt: at(120) },
            { kind: 'PAID', text: `Оплачено ${grn(amount + fee)}, кошти утримуються до підписання акта`, createdAt: at(119.9) },
            { kind: 'READY', text: 'Майстер підтвердив готовність приступити до роботи', createdAt: at(100) },
            { kind: 'STAGE', text: `${tpl.steps[0]}. Фото до початку робіт`, createdAt: at(72), photos: { create: stagePhoto(m.cat, 'BEFORE', turn) } },
            { kind: 'STAGE', text: `${tpl.steps[2]}. Роботу завершено`, createdAt: at(8), photos: { create: stagePhoto(m.cat, 'AFTER', turn) } },
            { kind: 'ACT_SUBMITTED', text: 'Майстер завершив роботу і надіслав акт виконаних робіт', createdAt: at(4) },
            { kind: 'ACT_CONFIRMED', text: 'Замовник підписав акт', createdAt: signed },
            { kind: 'PAYOUT', text: `Майстру виплачено ${grn(amount)}`, createdAt: new Date(signed.getTime() + 1000) },
          ],
        },
        act: {
          create: {
            worksDone: [title, ...tpl.steps].join('\n'), materials: tpl.materials, amount, warrantyMonths: tpl.warranty,
            submittedAt: at(4), confirmedAt: signed,
          },
        },
        deal: { create: deal },
      },
    });
  }
}

async function main() {
  if (process.argv.includes('--orders-only')) return seedDemoOrders();
  if (process.argv.includes('--friends-demo')) return seedFriendsDemo();
  // на хостингу сід запускається при кожному старті, але заповнює лише порожню базу
  if (process.argv.includes('--if-empty') && (await prisma.master.count()) > 0) {
    const hasPhotos = (await prisma.stagePhoto.count()) > 0;
    const hasParticipants = (await prisma.testSession.count({ where: { participant: { not: null } } })) > 0;
    if (hasPhotos || hasParticipants || !fs.existsSync(photoDir)) return console.log('seed: database not empty, skipped');
    console.log('seed: old demo data without photos, reseeding');
  }
  await prisma.friendship.deleteMany();
  await prisma.chat.deleteMany();
  await prisma.event.deleteMany();
  await prisma.completedDeal.deleteMany();
  await prisma.order.deleteMany();
  await prisma.user.deleteMany();
  await prisma.order.deleteMany();
  await prisma.testSession.deleteMany();
  await prisma.completedDeal.deleteMany();
  await prisma.master.deleteMany();
  await prisma.category.deleteMany();

  const pastSession = await prisma.testSession.create({ data: { seed: 0, userAgent: 'seed' } });
  const pastIds: string[] = [];
  for (const [i, name] of pastCustomers.entries()) {
    const u = await prisma.user.create({
      data: { role: 'CUSTOMER', name, email: `client${i + 1}@seed.local`, passwordHash: hash(randomBytes(12).toString('hex')), token: token() },
    });
    pastIds.push(u.id);
  }

  const catIds: Record<string, string> = {};
  for (const c of categories) {
    catIds[c.slug] = (await prisma.category.create({ data: c })).id;
  }

  for (const m of masters) {
    const created = await prisma.master.create({
      data: {
        slug: m.slug, name: m.name, district: m.district, categoryId: catIds[m.cat],
        verified: m.verified ?? true, starRating: m.star ?? null, externalReviews: m.ext ?? 0,
        yearsExperience: m.years, priceFrom: m.priceFrom, priceUnit: m.unit, bio: m.bio,
        responseHours: m.resp, phoneTail: m.tail, joinedAt: new Date(now - m.joinedDaysAgo * day),
      },
    });
    await seedMasterDeals(created.id, m, pastSession.id, pastIds);
    await prisma.user.create({
      data: { role: 'MASTER', name: m.name, email: `${m.slug.split('-')[0]}@demo.ua`, passwordHash: hash(DEMO_PASSWORD), token: token(), masterId: created.id },
    });
  }
  for (const c of customers) {
    await prisma.user.create({ data: { role: 'CUSTOMER', ...c, passwordHash: hash(DEMO_PASSWORD), token: token() } });
  }
  await seedDemoOrders();
  console.log(`seed: ${categories.length} categories, ${masters.length} masters, ${masters.length + customers.length} demo users`);
}

main().finally(() => prisma.$disconnect());
