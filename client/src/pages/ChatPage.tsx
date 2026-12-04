import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router';
import { useAppSelector } from '@/app/hooks';
import { useChat, useChats, useOpenChat, useSendMessage } from '@/shared/api/queries';
import type { ChatDetails } from '@/shared/api/types';
import { useTrack } from '@/features/session/useTrack';
import { ButtonLink } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import p from './Page.module.scss';
import s from './ChatPage.module.scss';

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
function when(iso: string) {
  const d = new Date(iso);
  return sameDay(d, new Date())
    ? d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
}
const dayLabel = (iso: string) => {
  const d = new Date(iso);
  return sameDay(d, new Date()) ? 'Сьогодні' : d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
};

// /chats/new/:slug: замовник натиснув "Написати майстру", відкриваємо наявний чат або створюємо новий
export function ChatStartPage() {
  const { slug } = useParams();
  const user = useAppSelector((st) => st.auth.user);
  const open = useOpenChat();
  const navigate = useNavigate();
  const track = useTrack();
  const started = useRef(false);

  useEffect(() => {
    if (!slug || user?.role !== 'CUSTOMER' || started.current) return;
    started.current = true;
    open.mutate(slug, {
      onSuccess: ({ id }) => {
        track('chat_open', { slug });
        navigate(`/chats/${id}`, { replace: true });
      },
    });
  }, [slug, user, open, navigate, track]);

  if (!user) return <Navigate to={`/login?next=/chats/new/${slug}`} replace />;
  if (user.role !== 'CUSTOMER') return <Navigate to="/chats" replace />;
  return (
    <section className={p.sectionTight}>
      <div className="wrap">{open.isError ? <p>Не вдалося відкрити чат. Спробуйте ще раз.</p> : <p>Відкриваємо чат...</p>}</div>
    </section>
  );
}

export function ChatPage() {
  const { id } = useParams();
  const user = useAppSelector((st) => st.auth.user);
  const { data: list, isLoading } = useChats(user?.id);

  if (!user)
    return (
      <section className={p.sectionTight}>
        <div className="wrap" style={{ maxWidth: 720 }}>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>Повідомлення</h1>
          <div className={p.panel}>
            <h3>Увійдіть, щоб листуватися з майстрами</h3>
            <p className={p.muted}>Обговоріть роботу до оплати прямо на платформі.</p>
            <ButtonLink to="/login?next=/chats">Увійти</ButtonLink>
          </div>
        </div>
      </section>
    );

  return (
    <section className={s.page}>
      <div className={`wrap ${s.layout}`} data-open={!!id}>
        <aside className={s.list} aria-label="Чати">
          <h1>Повідомлення</h1>
          {isLoading && <p className={p.muted}>Завантаження...</p>}
          {list?.length === 0 && (
            <div className={s.empty}>
              <p>
                {user.role === 'CUSTOMER'
                  ? 'Чатів ще немає. Відкрийте профіль майстра й натисніть Написати майстру.'
                  : 'Замовники ще не писали. Нові повідомлення зʼявляться тут.'}
              </p>
              {user.role === 'CUSTOMER' && (
                <ButtonLink to="/catalog" size="sm">
                  Знайти майстра
                </ButtonLink>
              )}
            </div>
          )}
          <ul>
            {list?.map((c) => (
              <li key={c.id}>
                <NavLink to={`/chats/${c.id}`} className={s.item}>
                  <span className={s.avatar} aria-hidden>
                    {c.title[0]}
                  </span>
                  <span className={s.itemBody}>
                    <span className={s.itemTop}>
                      <strong>{c.title}</strong>
                      {c.last && <time>{when(c.last.at)}</time>}
                    </span>
                    <span className={s.itemSub}>
                      <span>{c.last ? `${c.last.mine ? 'Ви: ' : ''}${c.last.text}` : c.subtitle}</span>
                      {c.unread > 0 && (
                        <b className={s.unread} aria-label={`${c.unread} нових`}>
                          {c.unread}
                        </b>
                      )}
                    </span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </aside>

        <div className={s.pane}>
          {id ? (
            <Conversation id={id} userId={user.id} />
          ) : (
            <div className={s.placeholder}>
              <Icon name="chat" size={28} />
              <p>Оберіть чат зліва</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Conversation({ id, userId }: { id: string; userId: string }) {
  const { data: c, isError } = useChat(id, userId);
  const send = useSendMessage(id);
  const track = useTrack();
  const [text, setText] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const count = c?.messages.length ?? 0;

  // нові повідомлення: прокручуємо донизу
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, id]);

  // поле росте разом з текстом, до 5 рядків
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  if (isError) return <p className={s.placeholder}>Чат не знайдено.</p>;
  if (!c) return <p className={s.placeholder}>Завантаження...</p>;

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t || send.isPending) return;
    send.mutate(t, {
      onSuccess: (r) => {
        setText('');
        track('chat_message', {
          slug: c.master.slug,
          role: c.role,
          masked: r.message.masked,
          offsite: r.message.offsite,
          strikes: r.strikes,
        });
      },
    });
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const isCustomer = c.role === 'CUSTOMER';
  const lastMine = [...c.messages].reverse().find((m) => m.mine);
  const seen = lastMine && c.otherReadAt && +new Date(c.otherReadAt) >= +new Date(lastMine.at);
  const { limit, strikes, blockedUntil, blockHours } = c.rules;
  const blocked = !!blockedUntil;

  return (
    <div className={s.chat}>
      <header className={s.head}>
        <Link to="/chats" className={s.backLink} aria-label="До списку чатів">
          <Icon name="back" size={20} />
        </Link>
        <div className={s.headWho}>
          {isCustomer ? (
            <>
              <Link to={`/masters/${c.master.slug}`}>
                <strong>{c.master.name}</strong>
              </Link>
              <small>
                {c.master.category.name} · {c.master.district} · відповідає до {c.master.responseHours} год
              </small>
            </>
          ) : (
            <>
              <strong>{c.customerName}</strong>
              <small>Замовник · {c.master.category.name}</small>
            </>
          )}
        </div>
        {isCustomer && (
          <ButtonLink to={`/order/${c.master.slug}`} size="sm" onClick={() => track('order_start', { slug: c.master.slug, from: 'chat' })}>
            <span className={s.wideOnly}>Замовити роботу</span>
            <span className={s.narrowOnly}>Замовити</span>
          </ButtonLink>
        )}
      </header>

      <div className={s.messages} ref={scroller} aria-live="polite">
        <Rules chat={c} />
        {c.messages.map((m, i) => {
          const prev = c.messages[i - 1];
          const newDay = !prev || !sameDay(new Date(prev.at), new Date(m.at));
          return (
            <div key={m.id} className={s.msgWrap}>
              {newDay && <div className={s.day}>{dayLabel(m.at)}</div>}
              <div className={s.msg} data-mine={m.mine}>
                <p>{m.text}</p>
                <time>{new Date(m.at).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}</time>
              </div>
              {(m.masked || m.offsite) && (
                <div className={s.masked} data-mine={m.mine}>
                  <Icon name="lock" size={14} />
                  {m.masked
                    ? 'Контакти приховано: гарантія діє лише для угод через платформу'
                    : 'Перенесення розмови в месенджери чи соцмережі порушує правила'}
                </div>
              )}
              {m === lastMine && seen && <div className={s.seen}>Прочитано</div>}
            </div>
          );
        })}
      </div>

      {!blocked && strikes > 0 && (
        <div className={s.warning} role="status">
          <Icon name="alert" size={18} />
          <p>
            Попередження {strikes} з {limit}. Контакти й месенджери в чаті заборонені правилами. Після {limit}-го порушення чат закриється
            на {blockHours} години.
          </p>
        </div>
      )}
      {blocked ? (
        <div className={s.blocked} role="status">
          <Icon name="lock" size={18} />
          <p>
            Чат призупинено до{' '}
            {new Date(blockedUntil!).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} за{' '}
            {limit} спроби вивести розмову з платформи.
            {isCustomer && ' Оформити замовлення з гарантією можна й зараз.'}
          </p>
        </div>
      ) : (
        <form className={s.composer} onSubmit={submit}>
          <label htmlFor="chat-text" className="visually-hidden">
            Повідомлення
          </label>
          <textarea
            id="chat-text"
            ref={area}
            rows={1}
            maxLength={1000}
            placeholder={isCustomer ? 'Напишіть повідомлення' : 'Відповідь замовнику'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
          />
          <button type="submit" className={s.send} disabled={!text.trim() || send.isPending} aria-label="Надіслати">
            <Icon name="send" size={20} />
          </button>
        </form>
      )}
      {send.isError && <p className={s.error}>Не вдалося надіслати. Спробуйте ще раз.</p>}
    </div>
  );
}

function Rules({ chat: c }: { chat: ChatDetails }) {
  return (
    <div className={s.rules}>
      <Icon name="shield" size={18} />
      <p>
        {c.role === 'CUSTOMER'
          ? 'Обговоріть обсяг, терміни й ціну до оплати. Телефони й посилання в чаті приховуються, а перенесення розмови в месенджери порушує правила: після 3 порушень чат закривається на добу. Гарантія і запис в історію майстра діють лише для угод через платформу.'
          : 'Замовник ще не оплатив роботу. Телефони й посилання в чаті приховуються, а перенесення розмови в месенджери порушує правила: після 3 порушень чат закривається на добу. Угода зарахується в історію лише після оплати через платформу.'}
      </p>
    </div>
  );
}
