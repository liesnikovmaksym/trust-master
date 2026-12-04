import { Link } from 'react-router';
import type { MasterSummary } from '@/shared/api/types';
import { Badge } from '@/shared/ui/Badge';
import { Icon } from '@/shared/ui/Icon';
import { num, plural, rating } from '@/shared/lib/format';
import s from './MasterCard.module.scss';

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

export function MasterCard({ m, onOpen, friends }: { m: MasterSummary; onOpen?: () => void; friends?: string[] }) {
  const st = m.stats;
  return (
    <article className={s.card}>
      <div className={s.top}>
        <div className={s.avatar} aria-hidden>
          {initials(m.name)}
        </div>
        <div>
          <h3 className={s.name}>
            <Link to={`/masters/${m.slug}`} onClick={onOpen}>
              {m.name}
            </Link>
          </h3>
          <div className={s.meta}>
            {m.category.name} · {m.district} · досвід {m.yearsExperience} {plural(m.yearsExperience, ['рік', 'роки', 'років'])}
          </div>
        </div>
      </div>

      <dl className={s.stats}>
        <div className={s.stat}>
          <dt>Рейтинг</dt>
          <dd>
            {m.starRating ? (
              <>
                <Icon name="star" size={16} />
                {rating(m.starRating)}
                <span style={{ fontWeight: 400, color: '#5b6474', fontSize: 14 }}>
                  ({num(m.externalReviews)} {plural(m.externalReviews, ['відгук', 'відгуки', 'відгуків'])})
                </span>
              </>
            ) : (
              <span style={{ fontWeight: 400, color: '#5b6474' }}>ще немає</span>
            )}
          </dd>
        </div>
        <div className={s.stat}>
          <dt>Угоди на платформі</dt>
          <dd>
            {st.dealsTotal} {plural(st.dealsTotal, ['угода', 'угоди', 'угод'])}
          </dd>
        </div>
      </dl>

      <div className={s.badges}>
        {friends && friends.length > 0 && (
          <Badge tone="ok" icon={<Icon name="users" />}>
            {friends.length === 1 ? `Рекомендує ${friends[0]}` : `Рекомендують ${friends.length} ${plural(friends.length, ['друг', 'друзі', 'друзів'])}`}
          </Badge>
        )}
        {m.verified && (
          <Badge tone="navy" icon={<Icon name="shield" />}>
            Особу перевірено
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
        {st.repeatClients > 0 && (
          <Badge tone="neutral" icon={<Icon name="repeat" />}>
            {st.repeatClients} повторних клієнтів
          </Badge>
        )}
      </div>

      <div className={s.bottom}>
        <span>
          від <strong>{num(m.priceFrom)} грн</strong> / {m.priceUnit}
        </span>
        <span>відповідає до {m.responseHours} год</span>
      </div>
    </article>
  );
}
