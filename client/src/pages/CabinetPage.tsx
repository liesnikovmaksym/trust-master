import { Navigate } from 'react-router';
import { useOrders } from '@/shared/api/queries';
import { useAppSelector } from '@/app/hooks';
import { ButtonLink } from '@/shared/ui/Button';
import { OrderList } from '@/shared/ui/OrderList';
import { uah } from '@/shared/lib/format';
import type { Order } from '@/shared/api/types';
import p from './Page.module.scss';
import s from './CabinetPage.module.scss';

const sum = (list: Order[]) => list.reduce((a, o) => a + o.price, 0);

export function CabinetPage() {
  const user = useAppSelector((st) => st.auth.user);
  const { data = [], isLoading } = useOrders(user?.id);

  if (!user) return <Navigate to="/login?role=MASTER&next=/cabinet" replace />;
  if (user.role !== 'MASTER') return <Navigate to="/orders" replace />;

  const newOnes = data.filter((o) => o.status === 'HELD');
  const active = data.filter((o) => o.status === 'IN_PROGRESS' || o.status === 'ACT_SUBMITTED');
  const done = data.filter((o) => o.status === 'COMPLETED');
  const direct = data.filter((o) => o.status === 'DIRECT');

  const groups = [
    { title: 'Нові, оплачені', hint: 'Кошти вже на утриманні. Підтвердіть готовність приступити.', list: newOnes },
    { title: 'У роботі', hint: 'Додавайте етапи й надішліть акт, коли завершите.', list: active },
    { title: 'Завершені', hint: 'Акт підписано, гроші виплачено.', list: done },
    { title: 'Прямі домовленості', hint: 'Замовник отримав ваш телефон. Ці угоди не потрапляють в історію.', list: direct },
  ].filter((g) => g.list.length);

  return (
    <section className={p.sectionTight}>
      <div className="wrap" style={{ maxWidth: 960 }}>
        <div className={p.head} style={{ marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>Кабінет майстра</h1>
            <p className={p.muted} style={{ margin: '4px 0 0' }}>
              {user.name}
            </p>
          </div>
          {user.masterSlug && (
            <ButtonLink to={`/masters/${user.masterSlug}`} variant="secondary" size="sm">
              Мій публічний профіль
            </ButtonLink>
          )}
        </div>

        <div className={s.stats}>
          <div>
            <span>Утримується на платформі</span>
            <strong>{uah(sum([...newOnes, ...active]))}</strong>
          </div>
          <div>
            <span>Виплачено</span>
            <strong>{uah(sum(done))}</strong>
          </div>
          <div>
            <span>Угод з актом</span>
            <strong>{done.length}</strong>
          </div>
        </div>

        {isLoading && <p>Завантаження...</p>}
        {!isLoading && data.length === 0 && (
          <div className={p.panel}>
            <h3>Замовлень поки немає</h3>
            <p className={p.muted}>Коли замовник оформить роботу у вашому профілі, вона зʼявиться тут.</p>
          </div>
        )}
        {groups.map((g) => (
          <div key={g.title} className={s.group}>
            <h2>
              {g.title} <span>{g.list.length}</span>
            </h2>
            <p className={p.muted}>{g.hint}</p>
            <OrderList orders={g.list} forMaster />
          </div>
        ))}
      </div>
    </section>
  );
}
