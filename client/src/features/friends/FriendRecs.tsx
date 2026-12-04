import { useEffect } from 'react';
import { Link } from 'react-router';
import { useAppSelector } from '@/app/hooks';
import { useFriendDeals } from '@/shared/api/queries';
import { useTrack } from '@/features/session/useTrack';
import { Icon } from '@/shared/ui/Icon';
import { reviewPhotoUrl } from '@/shared/ui/StagePhotos';
import { date, uah } from '@/shared/lib/format';
import s from './FriendRecs.module.scss';

// Угоди друзів з цим майстром. Видно лише замовнику, і лише ті угоди, які друг сам дозволив показувати.
export function FriendRecs({ slug }: { slug: string }) {
  const user = useAppSelector((st) => st.auth.user);
  const { data } = useFriendDeals(slug, user?.role === 'CUSTOMER' ? user.id : undefined);
  const track = useTrack();
  const count = data?.length ?? 0;

  useEffect(() => {
    if (count) track('friends_rec_view', { slug, deals: count });
  }, [count, slug, track]);

  if (!count) return null;
  const names = [...new Set(data!.map((d) => d.friend))];

  return (
    <section className={s.box} aria-labelledby="friend-recs">
      <h2 id="friend-recs">
        <Icon name="users" size={20} /> {names.length === 1 ? `Рекомендує ваш друг ${names[0]}` : `Рекомендують ваші друзі: ${names.join(', ')}`}
      </h2>
      <p className={s.lead}>Угоди оплачені через платформу й закриті підписаним актом. Друзі самі дозволили їх вам показувати.</p>
      <ul>
        {data!.map((d) => (
          <li key={d.orderId}>
            <div className={s.top}>
              <strong>{d.title}</strong>
              <span className={s.meta}>
                {d.friend} · {uah(d.amount)} · акт {date(d.confirmedAt)}
              </span>
            </div>
            {d.review ? (
              <blockquote className={s.quote}>
                <p>{d.review.text}</p>
                {d.review.photos.length > 0 && (
                  <div className={s.photos}>
                    {d.review.photos.map((id) => (
                      <a key={id} href={reviewPhotoUrl(id)} target="_blank" rel="noreferrer">
                        <img src={reviewPhotoUrl(id)} alt="Фото до відгуку" loading="lazy" />
                      </a>
                    ))}
                  </div>
                )}
                <footer>Відгук {d.friend}</footer>
              </blockquote>
            ) : (
              <p className={s.noReview}>Відгук ще не опубліковано</p>
            )}
          </li>
        ))}
      </ul>
      <Link to="/friends" className={s.manage}>
        Керувати друзями
      </Link>
    </section>
  );
}
