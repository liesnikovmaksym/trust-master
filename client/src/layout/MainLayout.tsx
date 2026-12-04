import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Header } from './Header';
import { Footer } from './Footer';
import { useTrack } from '@/features/session/useTrack';

export function MainLayout() {
  const { pathname, search } = useLocation();
  const track = useTrack();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    track('page_view');
  }, [pathname, search, track]);

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти до змісту
      </a>
      <Header />
      <main id="main">
        <Outlet />
      </main>
      {/* у чаті поле вводу притиснуте до низу екрана, футер там заважає */}
      {!pathname.startsWith('/chats') && <Footer />}
    </>
  );
}
