import { ButtonLink } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import p from './Page.module.scss';

export function SafeDealPage() {
  return (
    <>
      <section className={p.sectionTight}>
        <div className="wrap">
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)' }}>Безпечна угода</h1>
          <p className={p.lead}>Майстер отримує гроші, коли ви приймете роботу й підпишете акт.</p>
          <div className={p.grid3} style={{ marginTop: 32 }}>
            <div className={p.panel}>
              <div className={p.iconBox}><Icon name="lock" size={24} /></div>
              <h3>Утримання коштів</h3>
              <p className={p.muted}>Гроші зберігаються у ліцензованого платіжного партнера і надходять майстру лише після підписання акта.</p>
            </div>
            <div className={p.panel}>
              <div className={p.iconBox}><Icon name="doc" size={24} /></div>
              <h3>Спори</h3>
              <p className={p.muted}>Якщо є претензії, кошти заморожуються. Рішення ухвалюється за фото й актом: переробка, часткове або повне повернення.</p>
            </div>
            <div className={p.panel}>
              <div className={p.iconBox}><Icon name="shield" size={24} /></div>
              <h3>Гарантійний фонд</h3>
              <p className={p.muted}>За потреби замовнику компенсують збитки з гарантійного фонду платформи.</p>
            </div>
          </div>
        </div>
      </section>
      <section className={`${p.section} ${p.band}`}>
        <div className="wrap">
          <h2>Скільки це коштує</h2>
          <p style={{ maxWidth: '60ch' }}>Сервісний збір 5% від ціни майстра, однаковий для всіх угод і не більше 5 000 грн. Його платить замовник, майстер отримує свою ціну повністю.</p>
          <div className={p.formula} style={{ margin: '28px 0' }}>
            <div>15 000 грн<small>ціна майстра</small></div>
            <span>+</span>
            <div>750 грн<small>збір 5%</small></div>
            <span>=</span>
            <div>15 750 грн<small>сума до оплати</small></div>
          </div>
          <p>Гарантія діє лише для угод, оплачених через платформу.</p>
          <ButtonLink to="/catalog" variant="primary">Знайти майстра</ButtonLink>
        </div>
      </section>
    </>
  );
}
