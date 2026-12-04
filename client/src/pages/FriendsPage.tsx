import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAppSelector } from '@/app/hooks';
import { useFriendAction, useFriends, useInvite } from '@/shared/api/queries';
import type { MyShareableDeal } from '@/shared/api/types';
import { useTrack } from '@/features/session/useTrack';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { date } from '@/shared/lib/format';
import p from './Page.module.scss';
import s from './FriendsPage.module.scss';

const inviteUrl = (token: string) => `${location.origin}/friends/invite/${token}`;

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={p.sectionTight}>
      <div className="wrap" style={{ maxWidth: 880 }}>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>{title}</h1>
        {children}
      </div>
    </section>
  );
}

// Перемикач згоди: показувати угоду друзям
export function ShareSwitch({ deal, compact }: { deal: Pick<MyShareableDeal, 'id' | 'share' | 'review'>; compact?: boolean }) {
  const act = useFriendAction();
  const track = useTrack();
  const id = `share-${deal.id}`;
  return (
    <div className={s.share}>
      <label className={s.switch} htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={deal.share}
          disabled={act.isPending}
          onChange={(e) => {
            track('friends_share', { share: e.target.checked });
            act.mutate({ path: `/orders/${deal.id}/share`, body: { share: e.target.checked } });
          }}
        />
        <span aria-hidden />
        Показувати друзям
      </label>
      {!compact && (
        <small>
          {!deal.share
            ? 'Друзі не бачать цієї угоди'
            : deal.review === 'published'
              ? 'Друзі бачать угоду, акт і ваш відгук'
              : deal.review === 'waiting'
                ? 'Друзі бачать угоду, відгук побачать після публікації'
                : 'Друзі бачать угоду й акт'}
        </small>
      )}
    </div>
  );
}

export function FriendsPage() {
  const user = useAppSelector((st) => st.auth.user);
  const { data, isLoading } = useFriends(user?.role === 'CUSTOMER' ? user.id : undefined);
  const act = useFriendAction();
  const track = useTrack();
  const [copied, setCopied] = useState(false);

  if (!user)
    return (
      <Shell title="Друзі">
        <div className={p.panel}>
          <h3>Увійдіть як замовник</h3>
          <p className={p.muted}>Додайте друзів і дивіться, у яких майстрів вони вже замовляли.</p>
          <ButtonLink to="/login?next=/friends">Увійти</ButtonLink>
        </div>
      </Shell>
    );
  if (user.role !== 'CUSTOMER')
    return (
      <Shell title="Друзі">
        <div className={p.panel}>
          <p className={p.muted}>Друзі доступні замовникам: так вони бачать, у кого вже замовляли знайомі.</p>
        </div>
      </Shell>
    );

  const url = data ? inviteUrl(data.inviteToken) : '';
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    track('friends_invite_copy');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Shell title="Друзі">
      <p className={s.lead}>
        Якщо друг замовляв у майстра через платформу й підписав акт, ви побачите це в профілі майстра, а майстри, яких рекомендують друзі,
        будуть першими в каталозі. Але лише ті угоди, які друг сам дозволив показувати.
      </p>
      {isLoading && <p>Завантаження...</p>}
      {data && (
        <div className={s.stack}>
          <div className={p.panel}>
            <h3>Запросити друга</h3>
            <p className={p.muted}>Друзів додають лише за особистим посиланням, пошуку людей за іменем немає.</p>
            <div className={s.invite}>
              <input className={s.url} readOnly value={url} aria-label="Посилання-запрошення" onFocus={(e) => e.target.select()} />
              <Button variant="dark" onClick={copy}>
                <Icon name={copied ? 'check' : 'copy'} size={18} /> {copied ? 'Скопійовано' : 'Копіювати'}
              </Button>
            </div>
            <div className={s.inviteActions}>
              <a
                className={s.textLink}
                href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent('Додай мене в друзі на TrustMaster')}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => track('friends_invite_telegram')}
              >
                <Icon name="send" size={16} /> Надіслати в Telegram
              </a>
              <button
                type="button"
                className={s.textLink}
                disabled={act.isPending}
                onClick={() => {
                  if (confirm('Створити нове посилання? Старе перестане працювати.')) act.mutate({ path: '/friends/invite/rotate' });
                }}
              >
                <Icon name="repeat" size={16} /> Нове посилання
              </button>
            </div>
          </div>

          <div className={p.panel}>
            <h3>Ваші друзі{data.friends.length ? ` (${data.friends.length})` : ''}</h3>
            {data.friends.length === 0 ? (
              <p className={p.muted}>Поки нікого. Надішліть посилання людям, яким довіряєте.</p>
            ) : (
              <ul className={s.list}>
                {data.friends.map((f) => (
                  <li key={f.id}>
                    <span className={s.avatar} aria-hidden>
                      {f.name[0]}
                    </span>
                    <span className={s.who}>
                      <strong>{f.name}</strong>
                      <small>друзі з {date(f.since)}</small>
                    </span>
                    <button
                      type="button"
                      className={s.remove}
                      onClick={() => {
                        if (confirm(`Видалити ${f.name} з друзів? Ви перестанете бачити угоди одне одного.`)) {
                          track('friends_remove');
                          act.mutate({ path: `/friends/${f.id}`, method: 'DELETE' });
                        }
                      }}
                    >
                      Видалити
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={p.panel}>
            <h3>Що бачать ваші друзі</h3>
            <p className={p.muted}>
              За замовчуванням нічого. Увімкніть показ для угод, які готові порадити. Друзі побачать ваше імʼя, роботу, дату акта і відгук
              після його публікації. Для всіх інших відгук лишається анонімним, а майстер не знає, хто його рекомендує.
            </p>
            {data.myDeals.length === 0 ? (
              <p className={p.muted}>Тут зʼявляться ваші угоди, оплачені через платформу й закриті підписаним актом.</p>
            ) : (
              <ul className={s.deals}>
                {data.myDeals.map((d) => (
                  <li key={d.id}>
                    <div className={s.dealInfo}>
                      <Link to={`/orders/${d.id}`}>
                        №{d.number}: {d.title}
                      </Link>
                      <small>
                        {d.master.name}
                        {d.confirmedAt && ` · акт ${date(d.confirmedAt)}`}
                      </small>
                    </div>
                    <ShareSwitch deal={d} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

// /friends/invite/:token
export function InvitePage() {
  const { token } = useParams();
  const user = useAppSelector((st) => st.auth.user);
  const { data, isError, isLoading } = useInvite(token, user?.id);
  const act = useFriendAction();
  const navigate = useNavigate();
  const track = useTrack();

  let body: React.ReactNode;
  if (isLoading) body = <p>Завантаження...</p>;
  else if (isError || !data)
    body = (
      <div className={p.panel}>
        <h3>Посилання не працює</h3>
        <p className={p.muted}>Можливо, друг створив нове посилання. Попросіть надіслати його ще раз.</p>
      </div>
    );
  else
    body = (
      <div className={`${p.panel} ${s.inviteCard}`}>
        <span className={s.bigAvatar} aria-hidden>
          {data.inviter[0]}
        </span>
        <h3>{data.inviter} запрошує вас у друзі</h3>
        <p className={p.muted}>
          Друзі бачать угоди одне одного з майстрами, але лише ті, які кожен сам дозволив показувати. Видалити з друзів можна будь-коли.
        </p>
        {!user ? (
          <ButtonLink to={`/login?next=/friends/invite/${token}`}>Увійти, щоб прийняти</ButtonLink>
        ) : user.role !== 'CUSTOMER' ? (
          <p className={p.muted}>Друзі доступні лише замовникам. Увійдіть як замовник.</p>
        ) : data.self ? (
          <>
            <p className={p.muted}>Це ваше власне посилання. Надішліть його другу.</p>
            <ButtonLink to="/friends" variant="secondary">
              До друзів
            </ButtonLink>
          </>
        ) : data.alreadyFriends ? (
          <>
            <p>Ви вже друзі.</p>
            <ButtonLink to="/friends" variant="secondary">
              До друзів
            </ButtonLink>
          </>
        ) : (
          <div className={s.inviteActions}>
            <Button
              variant="dark"
              disabled={act.isPending}
              onClick={() =>
                act.mutate(
                  { path: `/friends/invite/${token}/accept` },
                  {
                    onSuccess: () => {
                      track('friends_accept');
                      navigate('/friends', { replace: true });
                    },
                  },
                )
              }
            >
              <Icon name="users" size={18} /> Додати в друзі
            </Button>
            <ButtonLink to="/" variant="secondary">
              Не зараз
            </ButtonLink>
          </div>
        )}
        {act.isError && <p className={s.error}>Не вдалося додати. Спробуйте ще раз.</p>}
      </div>
    );

  return <Shell title="Запрошення в друзі">{body}</Shell>;
}
