import { Link } from 'react-router';
import { useCategories } from '@/shared/api/queries';
import s from './Footer.module.scss';

export function Footer() {
  const { data: cats } = useCategories();
  return (
    <footer className={s.footer}>
      <div className="wrap">
        <div className={s.grid}>
          <div>
            <div className={s.brand}>TrustMaster</div>
            <p>Майстри з ремонту в Києві з історією угод, підтверджених оплатою.</p>
          </div>
          <div>
            <div className={s.title}>Послуги</div>
            <ul className={s.list}>
              {cats?.slice(0, 4).map((c) => (
                <li key={c.slug}>
                  <Link to={`/catalog?category=${c.slug}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className={s.title}>Сервіс</div>
            <ul className={s.list}>
              <li><Link to="/how-it-works">Як це працює</Link></li>
              <li><Link to="/safe-deal">Безпечна угода</Link></li>
              <li><Link to="/for-masters">Майстрам</Link></li>
              <li><Link to="/orders">Мої замовлення</Link></li>
            </ul>
          </div>
          <div>
            <div className={s.title}>Контакти</div>
            <ul className={s.list}>
              <li><a href="mailto:hello@trustmaster.example">hello@trustmaster.example</a></li>
              <li>Київ</li>
            </ul>
          </div>
        </div>
        <div className={s.bottom}>
          <span>Демонстраційна версія для перевірки ідеї. Майстри, угоди й відгуки вигадані, оплата не списується.</span>
          <span>2026 TrustMaster</span>
        </div>
      </div>
    </footer>
  );
}
