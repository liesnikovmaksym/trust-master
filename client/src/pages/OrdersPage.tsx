import { Navigate } from 'react-router';
import { useOrders } from '@/shared/api/queries';
import { useAppSelector } from '@/app/hooks';
import { ButtonLink } from '@/shared/ui/Button';
import { OrderList } from '@/shared/ui/OrderList';
import p from './Page.module.scss';

export function OrdersPage() {
  const user = useAppSelector((st) => st.auth.user);
  const { data, isLoading } = useOrders(user?.id);

  if (user?.role === 'MASTER') return <Navigate to="/cabinet" replace />;

  return (
    <section className={p.sectionTight}>
      <div className="wrap" style={{ maxWidth: 880 }}>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>Мої замовлення</h1>
        {!user ? (
          <div className={p.panel}>
            <h3>Увійдіть як замовник</h3>
            <p className={p.muted}>Тут будуть ваші замовлення, етапи робіт і акти на підпис.</p>
            <ButtonLink to="/login?next=/orders">Увійти</ButtonLink>
          </div>
        ) : (
          <>
            {isLoading && <p>Завантаження...</p>}
            {data && data.length === 0 && (
              <div className={p.panel}>
                <h3>Замовлень поки немає</h3>
                <p className={p.muted}>Знайдіть майстра в каталозі й оформіть замовлення.</p>
                <ButtonLink to="/catalog">Знайти майстра</ButtonLink>
              </div>
            )}
            {data && <OrderList orders={data} />}
          </>
        )}
      </div>
    </section>
  );
}
