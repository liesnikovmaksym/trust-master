import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShareSwitch } from './FriendsPage';
import { sessionReducer } from '@/features/session/sessionSlice';
import { orderReducer } from '@/features/order/orderSlice';
import { authReducer } from '@/features/auth/authSlice';

function renderSwitch(deal: { id: string; share: boolean; review: 'none' | 'waiting' | 'published' }) {
  const store = configureStore({ reducer: { session: sessionReducer, order: orderReducer, auth: authReducer } });
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <ShareSwitch deal={deal} />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('ShareSwitch: згода показати угоду друзям', () => {
  it('за замовчуванням вимкнено й пояснює наслідок', () => {
    renderSwitch({ id: 'o1', share: false, review: 'none' });
    expect(screen.getByRole('switch', { name: 'Показувати друзям' })).not.toBeChecked();
    expect(screen.getByText('Друзі не бачать цієї угоди')).toBeInTheDocument();
  });

  it('для відгуку, що ще чекає, каже, коли друзі його побачать', () => {
    renderSwitch({ id: 'o1', share: true, review: 'waiting' });
    expect(screen.getByText('Друзі бачать угоду, відгук побачать після публікації')).toBeInTheDocument();
  });

  it('натискання надсилає згоду на сервер', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ share: true }), { status: 200 }));
    localStorage.setItem('tm-auth', 'token-1');
    renderSwitch({ id: 'o1', share: false, review: 'none' });

    await userEvent.click(screen.getByRole('switch'));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/orders/o1/share');
    expect(init).toMatchObject({ method: 'POST', body: JSON.stringify({ share: true }) });
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer token-1');
  });
});
