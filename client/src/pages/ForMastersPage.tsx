import { Icon } from '@/shared/ui/Icon';
import p from './Page.module.scss';

export function ForMastersPage() {
  return (
    <section className={p.sectionTight}>
      <div className="wrap">
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)' }}>Майстрам</h1>
        <p className={p.lead}>Профіль майстра складається з угод, оплачених через платформу. Купити таку історію набагато складніше, ніж відгуки.</p>
        <div className={p.grid3} style={{ marginTop: 32 }}>
          <div className={p.panel}>
            <div className={p.iconBox}><Icon name="wallet" size={24} /></div>
            <h3>Повна ціна</h3>
            <p className={p.muted}>Комісії з вашої ціни немає. Сервісний збір платить замовник.</p>
          </div>
          <div className={p.panel}>
            <div className={p.iconBox}><Icon name="clock" size={24} /></div>
            <h3>Виплата в день акта</h3>
            <p className={p.muted}>Замовник платить наперед, тож гроші надходять вам у день підписання акта.</p>
          </div>
          <div className={p.panel}>
            <div className={p.iconBox}><Icon name="camera" size={24} /></div>
            <h3>Історія робіт</h3>
            <p className={p.muted}>Кожна угода з фото й актом додається у ваш профіль.</p>
          </div>
        </div>
        <div className={p.panel} style={{ marginTop: 16 }}>
          <h3>Підписка PRO, 300 грн на місяць</h3>
          <p className={p.muted}>Необовʼязкова. Умови підписки зʼявляться в повній версії.</p>
        </div>
        <p className={p.muted} style={{ marginTop: 24 }}>Реєстрація майстрів у демо-версії недоступна.</p>
      </div>
    </section>
  );
}
