import type { CompletedDeal, Master, Category } from '@prisma/client';

type MasterWithDeals = Master & { category: Category; deals: CompletedDeal[] };

// Правила відгуків з концепції: написати можна через 7 днів після акта,
// зʼявляється випадково через 14-28 днів, замовник може показати раніше, але не раніше 14 днів.
export const REVIEW_OPEN_DAYS = 7;
export const REVIEW_MIN_DAYS = 14;
export const REVIEW_MAX_DAYS = 28;
const DAY = 86_400_000;
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

export const reviewVisible = (d: Pick<CompletedDeal, 'reviewText' | 'reviewPublishAt'>, now = new Date()) =>
  !!d.reviewText && (!d.reviewPublishAt || d.reviewPublishAt <= now);

// Для публічного профілю: невидимий ще відгук не віддаємо взагалі.
export function publicDeal<T extends CompletedDeal & { reviewPhotos?: { id: string }[] }>(d: T) {
  const { reviewWrittenAt, reviewPublishAt, ...rest } = d;
  return reviewVisible(d) ? rest : { ...rest, reviewText: null, reviewRating: null, reviewPhotos: [] };
}

// Показники репутації рахуються лише з угод на платформі.
export function masterStats(m: MasterWithDeals) {
  const confirmed = m.deals.filter((d) => d.paymentConfirmed);
  // зірок до угод немає: репутацію складає історія угод, відгук лише текстовий
  const reviewed = confirmed.filter((d) => reviewVisible(d));
  return {
    dealsTotal: m.deals.length,
    dealsConfirmed: confirmed.length,
    dealsUnconfirmed: m.deals.length - confirmed.length,
    repeatClients: m.deals.filter((d) => d.repeatClient).length,
    dealReviews: reviewed.length,
  };
}

export function toMasterSummary(m: MasterWithDeals) {
  const { deals, phoneTail, categoryId, ...rest } = m;
  return {
    ...rest,
    category: { slug: m.category.slug, name: m.category.name },
    stats: masterStats(m),
    lastDeal: deals.length
      ? [...deals].sort((a, b) => +b.completedAt - +a.completedAt)[0].completedAt
      : null,
  };
}
