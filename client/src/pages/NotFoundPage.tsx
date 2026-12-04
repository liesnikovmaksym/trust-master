import { ButtonLink } from '@/shared/ui/Button';
import p from './Page.module.scss';

export function NotFoundPage() {
  return (
    <section className={p.section}>
      <div className="wrap">
        <h1>Сторінку не знайдено</h1>
        <p className={p.lead}>Можливо, посилання застаріло.</p>
        <ButtonLink to="/">На головну</ButtonLink>
      </div>
    </section>
  );
}
