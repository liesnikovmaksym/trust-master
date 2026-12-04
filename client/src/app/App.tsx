import { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { router } from './router';
import { useAppDispatch, useAppSelector } from './hooks';
import { startSession } from '@/features/session/sessionSlice';
import { loadMe } from '@/features/auth/authSlice';

export function App() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.session.status);
  const authReady = useAppSelector((s) => s.auth.ready);
  const isResults = window.location.pathname.startsWith('/results');

  useEffect(() => {
    if (!isResults) {
      dispatch(startSession());
      dispatch(loadMe());
    }
  }, [dispatch, isResults]);

  if (!isResults && (status !== 'ready' || !authReady)) {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', color: '#5b6474' }} role="status">
        {status === 'error' ? 'Сервер недоступний. Спробуйте оновити сторінку.' : 'Завантаження...'}
      </div>
    );
  }
  return <RouterProvider router={router} />;
}
