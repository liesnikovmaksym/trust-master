import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { logout } from '@/features/auth/authSlice';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/shared/ui/Icon';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { useTrack } from '@/features/session/useTrack';
import { useChats } from '@/shared/api/queries';
import s from './Header.module.scss';

export const navItems = [
  { to: '/catalog', label: 'Знайти майстра' },
  { to: '/how-it-works', label: 'Як це працює' },
  { to: '/safe-deal', label: 'Безпечна угода' },
  { to: '/for-masters', label: 'Майстрам' },
];

export function Logo() {
  return (
    <Link to="/" className={s.logo} aria-label="TrustMaster, на головну">
      <span className={s.mark}>
        <Icon name="shield" size={20} />
      </span>
      TrustMaster
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const track = useTrack();
  const user = useAppSelector((st) => st.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: chats } = useChats(user?.id);
  const unread = chats?.reduce((sum, c) => sum + c.unread, 0) ?? 0;
  const home = user?.role === 'MASTER' ? { to: '/cabinet', label: 'Кабінет майстра' } : { to: '/orders', label: 'Мої замовлення' };

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const signOut = () => {
    setOpen(false);
    dispatch(logout());
    qc.removeQueries({ queryKey: ['orders'] });
    qc.removeQueries({ queryKey: ['order'] });
    navigate('/');
  };

  return (
    <header className={s.header}>
      <div className={`wrap ${s.row}`}>
        <Logo />
        <nav className={s.nav} aria-label="Головне меню">
          {navItems.map((i) => (
            <NavLink key={i.to} to={i.to} className={s.link}>
              {i.label}
            </NavLink>
          ))}
        </nav>
        <div className={s.actions}>
          {user ? (
            <>
              <NavLink to={home.to} className={s.link}>
                {home.label}
              </NavLink>
              {user.role === 'CUSTOMER' && (
                <NavLink to="/friends" className={s.chats} aria-label="Друзі" title="Друзі">
                  <Icon name="users" size={20} />
                </NavLink>
              )}
              <NavLink to="/chats" className={s.chats} aria-label={unread ? `Повідомлення, ${unread} нових` : 'Повідомлення'} title="Повідомлення">
                <Icon name="chat" size={20} />
                {unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
              </NavLink>
              <span className={s.who} title={user.email}>
                <Icon name="user" size={18} />
                <span>
                  {user.name.split(' ')[0]}
                  <small>{user.role === 'MASTER' ? 'майстер' : 'замовник'}</small>
                </span>
              </span>
              <Button variant="secondary" size="sm" onClick={signOut}>
                Вийти
              </Button>
            </>
          ) : (
            <ButtonLink to="/login" variant="secondary" size="sm" onClick={() => track('login_click')}>
              Увійти
            </ButtonLink>
          )}
        </div>
        <button className={s.burger} aria-label="Відкрити меню" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
          <Icon name="menu" size={26} />
          {unread > 0 && <b className={s.dot} aria-hidden />}
        </button>
      </div>

      {/* Меню рендеримо в body: шапка має backdrop-filter, і всередині неї position: fixed рахувався б від шапки, а не від екрана */}
      {createPortal(
      <div id="mobile-menu" className={s.sheet} data-open={open} aria-hidden={!open} inert={!open}>
        <div className={s.sheetTop}>
          <Logo />
          <button className={s.burger} aria-label="Закрити меню" onClick={() => setOpen(false)}>
            <Icon name="close" size={26} />
          </button>
        </div>
        <nav className={s.sheetNav} aria-label="Мобільне меню">
          {navItems.map((i) => (
            <Link key={i.to} to={i.to}>
              {i.label}
            </Link>
          ))}
          {user && <Link to={home.to}>{home.label}</Link>}
          {user?.role === 'CUSTOMER' && <Link to="/friends">Друзі</Link>}
          {user && <Link to="/chats">Повідомлення{unread > 0 ? ` (${unread})` : ''}</Link>}
        </nav>
        <div className={s.sheetActions}>
          <ButtonLink to="/catalog?category=tile" block>
            Знайти майстра
          </ButtonLink>
          {user ? (
            <Button variant="secondary" block onClick={signOut}>
              Вийти ({user.name.split(' ')[0]}, {user.role === 'MASTER' ? 'майстер' : 'замовник'})
            </Button>
          ) : (
            <ButtonLink to="/login" variant="secondary" block>
              Увійти
            </ButtonLink>
          )}
        </div>
      </div>,
        document.body,
      )}

    </header>
  );
}
