import { Link } from 'react-router';
import { Badge } from '@/shared/ui/Badge';
import { Icon } from '@/shared/ui/Icon';
import { date, uah } from '@/shared/lib/format';
import { statusInfo } from '@/shared/lib/orderStatus';
import type { Order } from '@/shared/api/types';
import p from '@/pages/Page.module.scss';
import s from '@/pages/OrdersPage.module.scss';

export function OrderList({ orders, forMaster }: { orders: Order[]; forMaster?: boolean }) {
  return (
    <div className={s.list}>
      {orders.map((o) => {
        const info = statusInfo[o.status];
        return (
          <article key={o.id} className={s.item}>
            <div>
              <Link to={`/orders/${o.id}`}>
                Замовлення №{o.number}: {forMaster ? o.customer?.name ?? 'Замовник' : o.master.name}
              </Link>
              <div className={p.muted}>
                {o.description.length > 80 ? `${o.description.slice(0, 80)}...` : o.description} · {date(o.createdAt)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <strong>{uah(forMaster ? o.price : o.total)}</strong>
              <Badge tone={info.tone} icon={<Icon name={info.icon} />}>
                {info.label}
              </Badge>
            </div>
          </article>
        );
      })}
    </div>
  );
}
