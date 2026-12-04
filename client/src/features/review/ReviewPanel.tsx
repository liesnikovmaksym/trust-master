import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import type { OrderDetails, ReviewState } from '@/shared/api/types';
import { useOrderAction } from '@/shared/api/queries';
import { useTrack } from '@/features/session/useTrack';
import { Button } from '@/shared/ui/Button';
import { Field, fieldClass } from '@/shared/ui/Field';
import { Icon } from '@/shared/ui/Icon';
import { date, plural } from '@/shared/lib/format';
import { reviewPhotoUrl, shrink } from '@/shared/ui/StagePhotos';
import s from './ReviewPanel.module.scss';

const DAY = 86_400_000;
const daysLeft = (to: string, now: string) => Math.max(0, Math.ceil((+new Date(to) - +new Date(now)) / DAY));
const days = (n: number) => `${n} ${plural(n, ['день', 'дні', 'днів'])}`;
// частка пройденого шляху від from до to, для смуги очікування
const share = (from: string, to: string, now: string) =>
  Math.min(1, Math.max(0, (+new Date(now) - +new Date(from)) / (+new Date(to) - +new Date(from))));

type State = 'done' | 'now' | 'next';

function Step({ state, title, children }: { state: State; title: string; children: React.ReactNode }) {
  return (
    <li className={s[state]}>
      <i>{state === 'done' && <Icon name="check" size={14} />}</i>
      <div>
        <strong>{title}</strong>
        {children}
      </div>
    </li>
  );
}

function Bar({ value, tone }: { value: number; tone: 'amber' | 'ok' }) {
  return (
    <div className={s.bar} role="presentation">
      <span className={s[tone]} style={{ transform: `scaleX(${value})` }} />
    </div>
  );
}

export function ReviewPanel({ order: o, review: r }: { order: OrderDetails; review: ReviewState }) {
  const act = useOrderAction(o.id);
  const track = useTrack();
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 4 - photos.length);
    setPhotos([...photos, ...(await Promise.all(picked.map((f) => shrink(f))))]);
  };
  const confirmedAt = o.act?.confirmedAt ?? r.now;
  const opened = +new Date(r.now) >= +new Date(r.openAt);
  const written = !!r.writtenAt;
  const canShow = written && !r.published && r.showFrom && +new Date(r.now) >= +new Date(r.showFrom);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 10) return;
    track('review_write', { order: o.number });
    act.mutate({ path: 'review', body: { text, photos } });
  };

  return (
    <section className={s.panel} aria-labelledby="review-title">
      <h2 id="review-title">Відгук про роботу</h2>
      <p className={s.lead}>
        Анонімний і привʼязаний до цієї угоди. Тільки текст, без зірок: репутацію майстра складає історія угод, а відгук її доповнює.
      </p>

      <ol className={s.steps}>
        <Step state={opened ? 'done' : 'now'} title={opened ? 'Тиждень після акта минув' : 'Чекаємо тиждень після акта'}>
          {opened ? (
            <span className={s.meta}>Писати можна з {date(r.openAt)}</span>
          ) : (
            <>
              <p>
                Написати відгук можна буде {date(r.openAt)}, через {days(daysLeft(r.openAt, r.now))}. За тиждень видно, як робота поводиться в
                побуті.
              </p>
              <Bar value={share(confirmedAt, r.openAt, r.now)} tone="amber" />
              <span className={s.meta}>
                Акт підписано {date(confirmedAt)} · відкриється {date(r.openAt)}
              </span>
            </>
          )}
        </Step>

        <Step state={written ? 'done' : opened ? 'now' : 'next'} title={written ? 'Відгук написано' : 'Написати відгук'}>
          {written ? (
            <>
              <blockquote className={s.quote}>
                {r.text}
                {r.photos.length > 0 && (
                  <div className={s.photos}>
                    {r.photos.map((id) => (
                      <a key={id} className={s.thumb} href={reviewPhotoUrl(id)} target="_blank" rel="noreferrer">
                        <img src={reviewPhotoUrl(id)} alt="Фото до відгуку" loading="lazy" />
                      </a>
                    ))}
                  </div>
                )}
              </blockquote>
              <span className={s.meta}>Написано {date(r.writtenAt!)}</span>
            </>
          ) : opened ? (
            <form className={s.form} onSubmit={submit}>
              <Field id="review" label="Ваш відгук" hint="Від 10 до 500 символів. Майстер не побачить, хто його написав">
                <textarea
                  id="review"
                  className={fieldClass}
                  value={text}
                  maxLength={500}
                  onChange={(e) => setText(e.target.value)}
                  aria-describedby="review-hint"
                />
              </Field>
              <div className={s.photoField}>
                <span className={s.photoLabel}>Фото результату</span>
                <div className={s.photos}>
                  {photos.map((src, i) => (
                    <div key={i} className={s.thumb}>
                      <img src={src} alt={`Фото до відгуку ${i + 1}`} />
                      <button type="button" aria-label="Прибрати фото" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>
                        <Icon name="close" size={14} />
                      </button>
                    </div>
                  ))}
                  {photos.length < 4 && (
                    <button type="button" className={s.add} onClick={() => fileRef.current?.click()}>
                      <Icon name="camera" size={18} />
                      <span>Додати</span>
                    </button>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    hidden
                    onChange={(e) => {
                      addPhotos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
                <span className={s.meta}>Необовʼязково, до 4 фото. Покажуться разом з відгуком</span>
              </div>
              {act.isError && <p className={s.error}>Не вдалося зберегти відгук. Спробуйте ще раз.</p>}
              <div>
                <Button type="submit" variant="dark" disabled={act.isPending || text.trim().length < 10}>
                  Залишити відгук
                </Button>
              </div>
            </form>
          ) : (
            <p className={s.muted}>Форма відкриється {date(r.openAt)}.</p>
          )}
        </Step>

        <Step
          state={r.published ? 'done' : written ? 'now' : 'next'}
          title={r.published ? 'Відгук показано в історії майстра' : 'Публікація із затримкою'}
        >
          {r.published ? (
            <>
              <p>
                Зʼявився {date(r.publishedAt!)}. <Link to={`/masters/${o.master.slug}`}>Переглянути профіль майстра</Link>
              </p>
            </>
          ) : written ? (
            <>
              <p>
                Зʼявиться у випадковий день між {date(r.showFrom!)} і {date(r.latestAt!)}, гарантовано не пізніше місяця. Затримка не дає майстру
                звʼязати відгук із конкретним замовником.
              </p>
              <Bar value={share(r.writtenAt!, r.latestAt!, r.now)} tone="ok" />
              <span className={s.meta}>
                Минуло {days(Math.floor((+new Date(r.now) - +new Date(r.writtenAt!)) / DAY))} · найпізніше через {days(daysLeft(r.latestAt!, r.now))}
              </span>
              <div className={s.show}>
                <Button
                  variant="secondary"
                  disabled={!canShow || act.isPending}
                  onClick={() => {
                    track('review_show', { order: o.number });
                    act.mutate({ path: 'review/show' });
                  }}
                >
                  <Icon name="check" size={18} /> Показати зараз
                </Button>
                <span className={s.meta}>
                  {canShow
                    ? 'Можна показати раніше, бо минуло 2 тижні'
                    : `Показати самому можна з ${date(r.showFrom!)}, через ${days(daysLeft(r.showFrom!, r.now))}`}
                </span>
              </div>
            </>
          ) : (
            <p className={s.muted}>Після написання відгук зʼявиться через 2-4 тижні. Показати його самому можна не раніше ніж через 2 тижні.</p>
          )}
        </Step>
      </ol>
    </section>
  );
}
