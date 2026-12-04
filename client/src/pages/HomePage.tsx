import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCategories, useDistricts } from '@/shared/api/queries';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Icon } from '@/shared/ui/Icon';
import { fieldClass } from '@/shared/ui/Field';
import { WorkVisual } from '@/shared/ui/WorkVisual';
import { plural } from '@/shared/lib/format';
import p from './Page.module.scss';
import s from './HomePage.module.scss';

export function HomePage() {
  const { data: cats } = useCategories();
  const { data: districts } = useDistricts();
  const navigate = useNavigate();
  const [category, setCategory] = useState('');
  const [district, setDistrict] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (category) q.set('category', category);
    if (district) q.set('district', district);
    navigate(`/catalog${q.size ? `?${q}` : ''}`);
  };

  return (
    <>
      <section className={s.hero}>
        <div className={`wrap ${s.heroGrid}`}>
          <div className={s.heroText}>
            <h1>Майстри з ремонту в Києві з історією підтверджених угод</h1>
            <p className={p.lead}>
              Угоди, оплачені через платформу, мають акт і фото до та після. Гроші за роботу утримуються, поки ви не підпишете акт.
            </p>
            <ul className={s.facts}>
              <li>
                <Icon name="check" /> Особу майстра перевірено
              </li>
              <li>
                <Icon name="check" /> Збір 5%, не більше 5 000 грн
              </li>
            </ul>
            <form className={s.search} onSubmit={submit} role="search">
              <label className="visually-hidden" htmlFor="hero-cat">
                Вид робіт
              </label>
              <select id="hero-cat" className={fieldClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Усі види робіт</option>
                {cats?.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <label className="visually-hidden" htmlFor="hero-district">
                Район
              </label>
              <select id="hero-district" className={fieldClass} value={district} onChange={(e) => setDistrict(e.target.value)}>
                <option value="">Увесь Київ</option>
                {districts?.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <Button type="submit">
                <Icon name="search" /> Знайти майстра
              </Button>
            </form>
          </div>

          <div className={s.heroVisual} aria-label="Приклад угоди на платформі" role="group">
            <div className={s.deal}>
              <div className={s.dealHead}>
                <span>Угода №1042</span>
                <Badge tone="ok" icon={<Icon name="check" />}>
                  Підтверджено оплатою
                </Badge>
              </div>
              <div className={s.dealTitle}>Ванна кімната 4,5 м², плитка 30×60</div>
              <div className={s.ba}>
                <figure>
                  <WorkVisual visual="tile-1" stage="before" label="Ванна кімната до ремонту" />
                  <span>До</span>
                </figure>
                <figure>
                  <WorkVisual visual="tile-1" stage="after" label="Ванна кімната після укладання плитки" />
                  <span>Після</span>
                </figure>
              </div>
              <ol className={s.timeline}>
                <li className={s.done}>
                  <i><Icon name="check" size={14} /></i> Оплачено 15 750 грн
                </li>
                <li className={s.done}>
                  <i><Icon name="check" size={14} /></i> Роботу виконано, фото додано
                </li>
                <li className={s.now}>
                  <i /> Акт підписано, виплата майстру сьогодні
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className={p.section} aria-labelledby="cats-title">
        <div className="wrap">
          <div className={p.head}>
            <h2 id="cats-title">Види робіт</h2>
            <Link to="/catalog" className={p.back}>
              Усі майстри <Icon name="arrow" size={18} />
            </Link>
          </div>
          <div className={s.cats}>
            {cats?.map((c) => (
              <Link key={c.slug} to={`/catalog?category=${c.slug}`} className={s.cat}>
                <Icon name={c.slug} size={30} />
                <strong>{c.name}</strong>
                <small>
                  {c.masters} {plural(c.masters, ['майстер', 'майстри', 'майстрів'])}
                </small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={p.section} aria-labelledby="how-title" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className={p.head}>
            <h2 id="how-title">Як проходить угода</h2>
            <Link to="/how-it-works" className={p.back}>
              Докладніше <Icon name="arrow" size={18} />
            </Link>
          </div>
          <ol className={p.steps}>
            <li>
              <h3>Заявка</h3>
              <p>Опишіть роботу й оберіть майстра за його історією угод.</p>
            </li>
            <li>
              <h3>Оплата</h3>
              <p>Гроші надходять на платформу й чекають на акт.</p>
            </li>
            <li>
              <h3>Робота</h3>
              <p>Майстер виконує роботу й додає фото до та після.</p>
            </li>
            <li>
              <h3>Акт і виплата</h3>
              <p>Ви підписуєте акт, майстер отримує гроші того ж дня.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className={p.section} aria-labelledby="status-title" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className={p.head}>
            <h2 id="status-title">Що означають позначки в профілі</h2>
          </div>
          <div className={s.statusRow}>
            <div className={p.panel}>
              <Badge tone="navy" icon={<Icon name="shield" />}>Особу перевірено</Badge>
              <p style={{ marginTop: 16 }}>Майстер підтвердив особу через Дію або BankID. Це не оцінка якості робіт.</p>
            </div>
            <div className={p.panel}>
              <Badge tone="ok" icon={<Icon name="check" />}>Підтверджено оплатою</Badge>
              <p style={{ marginTop: 16 }}>Угоду оплачено через платформу, є акт і фото. Відгук до неї залишив саме замовник.</p>
            </div>
            <div className={p.panel}>
              <Badge tone="warn" icon={<Icon name="info" />}>Не підтверджено</Badge>
              <p style={{ marginTop: 16 }}>Майстер додав угоду сам, розрахунок був напряму. Платформа її не перевіряла.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={`${p.section} ${p.band}`} aria-labelledby="safe-title">
        <div className={`wrap ${s.bandGrid}`}>
          <div>
            <h2 id="safe-title">Гроші чекають на акт</h2>
            <ul className={s.bandList}>
              <li>
                <Icon name="lock" /> Оплата утримується на рахунку платіжного партнера до підписання акта.
              </li>
              <li>
                <Icon name="doc" /> Якщо є спір, кошти заморожуються до рішення за фото й актом.
              </li>
              <li>
                <Icon name="wallet" /> Майстер отримує повну ціну, збір платить замовник.
              </li>
            </ul>
            <ButtonLink to="/safe-deal" variant="onDark">
              Умови безпечної угоди
            </ButtonLink>
          </div>
          <div className={p.formula} aria-label="Приклад розрахунку">
            <div>
              15 000 грн<small>ціна майстра</small>
            </div>
            <span>+</span>
            <div>
              750 грн<small>збір 5%</small>
            </div>
            <span>=</span>
            <div>
              15 750 грн<small>сума до оплати</small>
            </div>
          </div>
        </div>
      </section>

      <section className={p.section} aria-labelledby="masters-title">
        <div className="wrap">
          <div className={p.panel} style={{ display: 'grid', gap: 20, padding: 32 }}>
            <h2 id="masters-title" style={{ margin: 0 }}>
              Ви майстер? Отримуйте замовлення без комісії з вашої ціни
            </h2>
            <p className={p.lead} style={{ margin: 0 }}>
              Пройдіть перевірку особи й беріть замовлення через платформу. Кожна завершена угода з актом зʼявляється у вашому профілі.
            </p>
            <div>
              <ButtonLink to="/for-masters" variant="dark">
                Умови для майстрів
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
