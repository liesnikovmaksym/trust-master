import { describe, expect, it } from 'vitest';
import { orderReducer, resetDraft, startDraft, updateDraft } from './orderSlice';
import { authReducer, logout } from '@/features/auth/authSlice';
import { AUTH_KEY } from '@/shared/api/http';

describe('чернетка замовлення', () => {
  const empty = orderReducer(undefined, { type: '@@init' });

  it('новий майстер починає чисту чернетку', () => {
    let s = orderReducer(empty, startDraft('roman'));
    s = orderReducer(s, updateDraft({ price: '5000', paymentMethod: 'PLATFORM' }));
    s = orderReducer(s, startDraft('ihor'));
    expect(s).toEqual({ ...empty, masterSlug: 'ihor' });
  });

  it('повернення до того самого майстра зберігає введене', () => {
    let s = orderReducer(empty, startDraft('roman'));
    s = orderReducer(s, updateDraft({ description: 'Плитка', step: 2 }));
    s = orderReducer(s, startDraft('roman'));
    expect(s).toMatchObject({ masterSlug: 'roman', description: 'Плитка', step: 2 });
  });

  it('скидання', () => {
    const s = orderReducer(orderReducer(empty, startDraft('roman')), resetDraft());
    expect(s).toEqual(empty);
  });
});

describe('вихід з акаунта', () => {
  it('прибирає користувача й токен', () => {
    localStorage.setItem(AUTH_KEY, 'token');
    const s = authReducer({ user: { id: '1', role: 'CUSTOMER', name: 'Олена', email: 'o@x.ua', masterId: null } as never, ready: true }, logout());
    expect(s.user).toBeNull();
    expect(localStorage.getItem(AUTH_KEY)).toBeNull();
  });
});
