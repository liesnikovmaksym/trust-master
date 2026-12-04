import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useMaster } from '@/shared/api/queries';
import { useTrack } from '@/features/session/useTrack';
import { useAppSelector } from '@/app/hooks';
import { initials } from '@/features/catalog/MasterCard';
import { Badge } from '@/shared/ui/Badge';
import { Icon } from '@/shared/ui/Icon';
import { ButtonLink } from '@/shared/ui/Button';
import { WorkVisual } from '@/shared/ui/WorkVisual';
import { photoUrl, reviewPhotoUrl } from '@/shared/ui/StagePhotos';
import type { Deal, PhotoPhase } from '@/shared/api/types';

// справжнє фото з етапів угоди: перше «до» і останнє «після»
const realPhoto = (d: Deal, phase: PhotoPhase) => {
  const list = d.order?.updates?.flatMap((u) => u.photos).filter((ph) => ph.phase === phase) ?? [];
  return (phase === 'BEFORE' ? list[0] : list[list.length - 1])?.id;
};
import { date, num, plural, rating, since, uah } from '@/shared/lib/format';
import { ActView } from './OrderDetailsPage';
import { FriendRecs } from '@/features/friends/FriendRecs';
import p from './Page.module.scss';
import s from './MasterPage.module.scss';

export function MasterPage() {
  const { slug } = useParams();
  const { data: m, isLoading, isError } = useMaster(slug);
  const track = useTrack();
  const user = useAppSelector((st) => st.auth.user);

  useEffect(() => {
    if (slug) track('master_view', { slug });
  }, [slug, track]);

  if (isLoading) return <div className={`wrap ${p.sectionTight}`}>Завантаження...</div>;
  if (isError || !m)
    return (
      <div className={`wrap ${p.sectionTight}`}>
        <h1>Майстра не знайдено</h1>
        <Link to="/catalog" className={p.back}>
          <Icon name="back" size={18} /> До каталогу
        </Link>
      </div>
    );

  const st = m.stats;

  return (
    <section className={`${p.sectionTight} ${s.page}`}>
      <div className="wrap">
        <Link to={`/catalog?category=${m.category.slug}`} className={p.back}>
          <Icon name="back" size={18} /> {m.category.name}
        </Link>

        <div className={s.layout} style={{ marginTop: 12 }}>
          <div>
            <div className={s.profile}>
              <div className={s.avatar} aria-hidden>
                {initials(m.name)}
              </div>
              <div>
                <h1>{m.name}</h1>
                <div className={p.muted}>
                  {m.category.name} · {m.district} · на платформі {since(m.joinedAt)}
                </div>
              </div>
            </div>

            <div className={s.badges}>
              {m.verified && (
                <Badge tone="navy" icon={<Icon name="shield" />}>
                  Особу перевірено через Дію
                </Badge>
              )}
              {st.dealsConfirmed > 0 && (
                <Badge tone="ok" icon={<Icon name="check" />}>
                  {st.dealsConfirmed} підтверджено оплатою
                </Badge>
              )}
              {st.dealsUnconfirmed > 0 && (
                <Badge tone="warn" icon={<Icon name="info" />}>
                  {st.dealsUnconfirmed} не підтверджено
                </Badge>
              )}
            </div>

            <p style={{ maxWidth: '65ch' }}>{m.bio}</p>

            <dl className={s.stats}>
              <div>
                <dt>Рейтинг</dt>
                <dd>
                  {m.starRating ? rating(m.starRating) : '–'}
                  <small>
                    {num(m.externalReviews)} {plural(m.externalReviews, ['відгук', 'відгуки', 'відгуків'])}
                  </small>
                </dd>
              </div>
              <div>
                <dt>Угоди на платформі</dt>
                <dd>
                  {st.dealsTotal}
                  <small>з них {st.dealsConfirmed} з оплатою</small>
                </dd>
              </div>
              <div>
                <dt>Відгуки до угод</dt>
                <dd>
                  {st.dealReviews}
                  <small>анонімні, лише після оплаченої угоди</small>
                </dd>
              </div>
              <div>
                <dt>Повторні клієнти</dt>
                <dd>
                  {st.repeatClients}
                  <small>найняли вдруге</small>
                </dd>
              </div>
            </dl>

            <FriendRecs slug={m.slug} />

            <h2 style={{ fontSize: '1.6rem' }}>Історія угод</h2>

            {m.externalReviews > 0 && (
              <div className={s.external}>
                <strong>
                  Рейтинг {m.starRating ? rating(m.starRating) : ''} складено з {num(m.externalReviews)}{' '}
                  {plural(m.externalReviews, ['відгуку', 'відгуків', 'відгуків'])} з інших сайтів.
                </strong>{' '}
                Ці відгуки не прив'язані до угод на платформі.
              </div>
            )}

            {m.deals.length === 0 ? (
              <div className={p.panel}>
                <h3>Угод на платформі ще немає</h3>
                <p className={p.muted}>Майстер нещодавно зареєструвався. Тут з'являтимуться угоди з актом і фото.</p>
              </div>
            ) : (
              <div className={s.deals}>
                {m.deals.map((d) => (
                  <article key={d.id} className={s.deal}>
                    {d.paymentConfirmed ? (
                      <div className={s.photos}>
                        <figure>
                          {realPhoto(d, 'BEFORE') ? (
                            <img src={photoUrl(realPhoto(d, 'BEFORE')!)} alt={`${d.title}, до робіт`} loading="lazy" />
                          ) : (
                            <WorkVisual visual={d.visual} stage="before" label={`${d.title}, до робіт`} />
                          )}
                          <span>До</span>
                        </figure>
                        <figure>
                          {realPhoto(d, 'AFTER') ? (
                            <img src={photoUrl(realPhoto(d, 'AFTER')!)} alt={`${d.title}, після робіт`} loading="lazy" />
                          ) : (
                            <WorkVisual visual={d.visual} stage="after" label={`${d.title}, після робіт`} />
                          )}
                          <span>Після</span>
                        </figure>
                      </div>
                    ) : (
                      <div className={s.noPhotos}>Фото й акт не додано</div>
                    )}
                    <div>
                      <div className={s.dealHead}>
                        <h3>{d.title}</h3>
                        {d.paymentConfirmed ? (
                          <Badge tone="ok" icon={<Icon name="check" />}>
                            Підтверджено оплатою
                          </Badge>
                        ) : (
                          <Badge tone="warn" icon={<Icon name="info" />}>
                            Не підтверджено
                          </Badge>
                        )}
                      </div>
                      <div className={s.dealMeta}>
                        {d.district} · {uah(d.amount)} · {date(d.completedAt)}
                        {d.repeatClient && ' · повторний клієнт'}
                      </div>
                      {d.order?.act && (
                        <details className={s.actBox}>
                          <summary>Акт виконаних робіт №{d.order.number}</summary>
                          <ActView act={d.order.act} order={{ number: d.order.number, master: { name: m.name } }} photos={d.order.updates?.flatMap((u) => u.photos) ?? []} compact />
                        </details>
                      )}
                      {d.paymentConfirmed && d.reviewText && (
                        <blockquote className={s.review}>
                          <p>{d.reviewText}</p>
                          {!!d.reviewPhotos?.length && (
                            <div className={s.reviewPhotos}>
                              {d.reviewPhotos.map((ph) => (
                                <a key={ph.id} href={reviewPhotoUrl(ph.id)} target="_blank" rel="noreferrer">
                                  <img src={reviewPhotoUrl(ph.id)} alt="Фото до відгуку" loading="lazy" />
                                </a>
                              ))}
                            </div>
                          )}
                          <footer>Анонімний відгук замовника цієї угоди</footer>
                        </blockquote>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className={s.aside} aria-label="Замовлення">
            <div>
              <div className={p.muted} style={{ fontSize: 14 }}>
                Вартість
              </div>
              <div className={s.price}>
                від {num(m.priceFrom)} грн / {m.priceUnit}
              </div>
            </div>
            <ul>
              <li>
                <Icon name="clock" size={18} /> Відповідає до {m.responseHours} год
              </li>
              <li>
                <Icon name="pin" size={18} /> {m.district}
              </li>
              <li>
                <Icon name="user" size={18} /> Досвід {m.yearsExperience} {plural(m.yearsExperience, ['рік', 'роки', 'років'])}
              </li>
            </ul>
            <ButtonLink to={`/order/${m.slug}`} block onClick={() => track('order_start', { slug: m.slug })}>
              Замовити роботу
            </ButtonLink>
            {user?.role !== 'MASTER' && (
              <ButtonLink to={`/chats/new/${m.slug}`} variant="secondary" block onClick={() => track('chat_start', { slug: m.slug })}>
                <Icon name="chat" size={18} /> Написати майстру
              </ButtonLink>
            )}
            <p className={s.chatNote}>Обговоріть роботу в чаті до оплати. Платите лише після домовленості.</p>
          </aside>
        </div>
      </div>
      <div className={s.bar}>
        <div>
          <small>Вартість</small>
          <strong>
            від {num(m.priceFrom)} грн / {m.priceUnit}
          </strong>
        </div>
        <div className={s.barActions}>
          {user?.role !== 'MASTER' && (
            <ButtonLink
              to={`/chats/new/${m.slug}`}
              variant="secondary"
              aria-label="Написати майстру"
              onClick={() => track('chat_start', { slug: m.slug, from: 'mobile_bar' })}
            >
              <Icon name="chat" size={20} />
            </ButtonLink>
          )}
          <ButtonLink to={`/order/${m.slug}`} onClick={() => track('order_start', { slug: m.slug, from: 'mobile_bar' })}>
            Замовити роботу
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
