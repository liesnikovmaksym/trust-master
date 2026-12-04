import { describe, expect, it } from 'vitest';
import { date, plural, rating, uah } from './format';
import { seededShuffle } from './shuffle';
import { qs } from '@/shared/api/http';

// Intl у різних версіях Node ставить різні пробіли між розрядами
const spaces = (s: string) => s.replace(/[\s  ]/g, ' ');

describe('format', () => {
  it.each([
    [1, 'угода'],
    [2, 'угоди'],
    [5, 'угод'],
    [11, 'угод'],
    [21, 'угода'],
    [24, 'угоди'],
    [112, 'угод'],
  ])('plural(%i) -> %s', (n, form) => {
    expect(plural(n, ['угода', 'угоди', 'угод'])).toBe(form);
  });

  it('гривні з розрядами', () => {
    expect(spaces(uah(10500))).toBe('10 500 грн');
  });

  it('рейтинг з комою', () => {
    expect(rating(4.75)).toBe('4,8');
  });

  it('дата українською', () => {
    expect(date(new Date(2026, 11, 5))).toBe('5 грудня 2026');
  });
});

describe('seededShuffle: порядок майстрів для учасника', () => {
  const masters = ['a', 'b', 'c', 'd', 'e', 'f'].map((slug) => ({ slug }));

  it('той самий seed дає той самий порядок незалежно від вхідного', () => {
    const one = seededShuffle(masters, 42).map((m) => m.slug);
    const two = seededShuffle([...masters].reverse(), 42).map((m) => m.slug);
    expect(one).toEqual(two);
  });

  it('нічого не губить і не змінює вхідний масив', () => {
    const copy = [...masters];
    const out = seededShuffle(masters, 7);
    expect(out.map((m) => m.slug).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(masters).toEqual(copy);
  });

  it('різні учасники отримують різний порядок', () => {
    const orders = new Set([1, 2, 3, 4, 5].map((seed) => seededShuffle(masters, seed).map((m) => m.slug).join('')));
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('qs', () => {
  it('пропускає порожні значення', () => {
    expect(qs({ category: 'tile', district: '', q: null, page: 2 })).toBe('?category=tile&page=2');
    expect(qs({})).toBe('');
  });
});
