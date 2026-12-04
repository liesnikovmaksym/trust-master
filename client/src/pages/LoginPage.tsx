import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { login, register } from '@/features/auth/authSlice';
import { useDemoAccounts } from '@/shared/api/queries';
import { useTrack } from '@/features/session/useTrack';
import { Field, fieldClass } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import type { AuthUser, Role } from '@/shared/api/types';
import p from './Page.module.scss';
import s from './LoginPage.module.scss';

export const homeFor = (u: AuthUser) => (u.role === 'MASTER' ? '/cabinet' : '/orders');

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const track = useTrack();
  const user = useAppSelector((st) => st.auth.user);
  const [params] = useSearchParams();
  const next = params.get('next');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<Role>(params.get('role') === 'MASTER' ? 'MASTER' : 'CUSTOMER');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: demo } = useDemoAccounts();

  if (user) return <Navigate to={next ?? homeFor(user)} replace />;

  const go = (u: AuthUser) => {
    track('login', { role: u.role });
    navigate(next && (u.role === 'CUSTOMER' || !(next.startsWith('/order/') || next.startsWith('/chats/new/'))) ? next : homeFor(u), { replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u =
        mode === 'login'
          ? await dispatch(login({ email: form.email, password: form.password })).unwrap()
          : await dispatch(register(form)).unwrap();
      go(u);
    } catch {
      setError(mode === 'login' ? 'Невірна пошта або пароль' : 'Не вдалося створити акаунт. Можливо, ця пошта вже зайнята.');
    } finally {
      setBusy(false);
    }
  };

  const quick = async (email: string) => {
    if (!demo) return;
    setBusy(true);
    try {
      go(await dispatch(login({ email, password: demo.password })).unwrap());
    } finally {
      setBusy(false);
    }
  };

  const accounts = demo?.users.filter((u) => u.role === role) ?? [];

  return (
    <section className={p.sectionTight}>
      <div className={`wrap ${s.layout}`}>
        <div className={p.panel}>
          <h1 className={s.title}>{mode === 'login' ? 'Вхід' : 'Реєстрація замовника'}</h1>
          <p className={p.muted}>
            {mode === 'login'
              ? 'Замовник бачить свої замовлення й підписує акти. Майстер веде роботи й складає акт.'
              : 'Акаунт потрібен, щоб оформлювати замовлення й підписувати акти.'}
          </p>
          <form className={s.form} onSubmit={submit}>
            {mode === 'register' && (
              <Field id="l-name" label="Імʼя">
                <input id="l-name" className={fieldClass} autoComplete="name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
            )}
            <Field id="l-email" label="Електронна пошта">
              <input id="l-email" type="email" className={fieldClass} autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field id="l-pass" label="Пароль" hint={mode === 'register' ? 'Щонайменше 6 символів' : undefined}>
              <input
                id="l-pass"
                type="password"
                className={fieldClass}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={mode === 'register' ? 6 : undefined}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}
            <Button type="submit" variant="dark" block disabled={busy}>
              {mode === 'login' ? 'Увійти' : 'Створити акаунт'}
            </Button>
          </form>
          <button type="button" className={s.switch} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Немає акаунта? Зареєструватися як замовник' : 'Вже є акаунт? Увійти'}
          </button>
        </div>

        <div className={p.panel}>
          <h2 className={s.sub}>Демо-акаунти</h2>
          <p className={p.muted}>
            Вхід в один клік. Пароль для всіх: <code>{demo?.password ?? '...'}</code>
          </p>
          <div className={s.tabs} role="tablist" aria-label="Роль">
            {(['CUSTOMER', 'MASTER'] as Role[]).map((r) => (
              <button key={r} type="button" role="tab" aria-selected={role === r} className={s.tab} onClick={() => setRole(r)}>
                {r === 'CUSTOMER' ? 'Замовники' : 'Майстри'}
              </button>
            ))}
          </div>
          <ul className={s.accounts}>
            {accounts.map((a) => (
              <li key={a.email}>
                <div>
                  <strong>{a.name}</strong>
                  <span>{a.note ?? a.email}</span>
                </div>
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => quick(a.email)}>
                  Увійти
                </Button>
              </li>
            ))}
          </ul>
          {role === 'MASTER' && (
            <p className={p.muted} style={{ fontSize: 14, marginTop: 12 }}>
              <Badge tone="navy">Майстер</Badge> бачить замовлення, які оформили саме до нього.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
