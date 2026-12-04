import { describe, expect, it } from 'vitest';
import { FEE_CAP, quote } from '../../src/services/fee.js';
import { addDays, masterStats, reviewVisible } from '../../src/services/masters.js';
import { checkPassword, hashPassword } from '../../src/lib/auth.js';
import { shortName } from '../../src/routes/friends.js';

describe('quote: сервісний збір 5%', () => {
  it('додає 5% до ціни майстра', () => {
    expect(quote(10_000)).toMatchObject({ price: 10_000, serviceFee: 500, total: 10_500 });
  });
  it('округлює збір до гривні', () => {
    expect(quote(1_234).serviceFee).toBe(62);
  });
  it('не більше 5 000 грн', () => {
    expect(quote(1_000_000)).toMatchObject({ serviceFee: FEE_CAP, total: 1_005_000 });
  });
});

describe('reviewVisible: відгук зʼявляється із затримкою', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  it('без тексту відгуку немає', () => {
    expect(reviewVisible({ reviewText: null, reviewPublishAt: null }, now)).toBe(false);
  });
  it('до дати публікації прихований', () => {
    expect(reviewVisible({ reviewText: 'Добре', reviewPublishAt: addDays(now, 3) }, now)).toBe(false);
  });
  it('після дати публікації видно', () => {
    expect(reviewVisible({ reviewText: 'Добре', reviewPublishAt: addDays(now, -1) }, now)).toBe(true);
  });
});

describe('masterStats: репутація лише з угод', () => {
  const deal = (over: Record<string, unknown>) =>
    ({ paymentConfirmed: true, repeatClient: false, reviewText: null, reviewPublishAt: null, ...over }) as never;
  it('рахує підтверджені, непідтверджені, повторні й видимі відгуки', () => {
    const stats = masterStats({
      deals: [
        deal({}),
        deal({ repeatClient: true, reviewText: 'Чудово', reviewPublishAt: new Date('2020-01-01') }),
        deal({ reviewText: 'Ще не видно', reviewPublishAt: new Date('2999-01-01') }),
        deal({ paymentConfirmed: false }),
      ],
    } as never);
    expect(stats).toEqual({ dealsTotal: 4, dealsConfirmed: 3, dealsUnconfirmed: 1, repeatClients: 1, dealReviews: 1 });
  });
});

describe('паролі', () => {
  it('правильний пароль проходить, неправильний ні', () => {
    const stored = hashPassword('secret12');
    expect(stored).not.toContain('secret12');
    expect(checkPassword('secret12', stored)).toBe(true);
    expect(checkPassword('secret13', stored)).toBe(false);
    expect(checkPassword('secret12', 'broken')).toBe(false);
  });
});

describe('shortName: друзі бачать імʼя й літеру прізвища', () => {
  it.each([
    ['Петро Іваненко', 'Петро І.'],
    ['Олена', 'Олена'],
  ])('%s -> %s', (full, short) => expect(shortName(full)).toBe(short));
});
