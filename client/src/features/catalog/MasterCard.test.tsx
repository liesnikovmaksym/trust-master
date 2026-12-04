import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { MasterCard, initials } from './MasterCard';
import type { MasterSummary } from '@/shared/api/types';

const master: MasterSummary = {
  id: 'm1',
  slug: 'roman-kravets',
  name: 'Роман Кравець',
  district: 'Сихів',
  verified: true,
  starRating: 4.8,
  externalReviews: 21,
  yearsExperience: 5,
  priceFrom: 450,
  priceUnit: 'м2',
  bio: '',
  responseHours: 2,
  joinedAt: '2024-01-01',
  category: { slug: 'tile', name: 'Плитка' },
  stats: { dealsTotal: 3, dealsConfirmed: 2, dealsUnconfirmed: 1, repeatClients: 0, dealReviews: 1 },
  lastDeal: null,
};

const renderCard = (friends?: string[]) =>
  render(
    <MemoryRouter>
      <MasterCard m={master} friends={friends} />
    </MemoryRouter>,
  );

describe('MasterCard', () => {
  it('показує майстра, угоди й посилання на профіль', () => {
    renderCard();
    expect(screen.getByRole('link', { name: 'Роман Кравець' })).toHaveAttribute('href', '/masters/roman-kravets');
    expect(screen.getByText('3 угоди')).toBeInTheDocument();
    expect(screen.getByText('2 підтверджено оплатою')).toBeInTheDocument();
    expect(screen.getByText('1 не підтверджено')).toBeInTheDocument();
    expect(screen.getByText(/досвід 5 років/)).toBeInTheDocument();
    expect(screen.queryByText(/Рекоменду/)).not.toBeInTheDocument();
  });

  it('значок одного друга', () => {
    renderCard(['Петро І.']);
    expect(screen.getByText('Рекомендує Петро І.')).toBeInTheDocument();
  });

  it('значок кількох друзів', () => {
    renderCard(['Петро І.', 'Ірина К.']);
    expect(screen.getByText('Рекомендують 2 друзі')).toBeInTheDocument();
  });

  it('ініціали', () => {
    expect(initials('Роман Кравець')).toBe('РК');
  });
});
