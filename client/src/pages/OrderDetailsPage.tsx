import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useOrder, useOrderAction } from '@/shared/api/queries';
import { useAppSelector } from '@/app/hooks';
import { useTrack } from '@/features/session/useTrack';
import { Icon } from '@/shared/ui/Icon';
import { Badge } from '@/shared/ui/Badge';
import { PhotoGallery, PhotoPicker, type DraftPhoto } from '@/shared/ui/StagePhotos';
import { ReviewPanel } from '@/features/review/ReviewPanel';
import { ShareSwitch } from './FriendsPage';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Field, fieldClass } from '@/shared/ui/Field';
import { date, dateTime, plural, uah } from '@/shared/lib/format';
import { flow, statusInfo, updateTitle } from '@/shared/lib/orderStatus';
import type { Act, OrderDetails, StagePhoto } from '@/shared/api/types';
import p from './Page.module.scss';
import s from './OrdersPage.module.scss';
import d from './OrderDetailsPage.module.scss';

export function OrderDetailsPage() {
  const { id = '' } = useParams();
  const user = useAppSelector((st) => st.auth.user);
  const { data: o, isLoading, isError } = useOrder(id, user?.id);
  const isMaster = user?.role === 'MASTER';
  const backTo = isMaster ? '/cabinet' : '/orders';
  const backLabel = isMaster ? 'Кабінет майстра' : 'Мої замовлення';

  if (!user)
    return (
      <div className={`wrap ${p.sectionTight}`}>
        <h1>Увійдіть, щоб побачити замовлення</h1>
        <ButtonLink to={`/login?next=/orders/${id}`}>Увійти</ButtonLink>
      </div>
    );
  if (isLoading) return <div className={`wrap ${p.sectionTight}`}>Завантаження...</div>;
  if (isError || !o)
    return (
      <div className={`wrap ${p.sectionTight}`}>
        <h1>Замовлення не знайдено</h1>
        <Link to={backTo} className={p.back}>
          {backLabel}
        </Link>
      </div>
    );

  const info = statusInfo[o.status];
  const platform = o.paymentMethod === 'PLATFORM';

  return (
    <section className={p.sectionTight}>
      <div className="wrap">
        <Link to={backTo} className={p.back}>
          <Icon name="back" size={18} /> {backLabel}
        </Link>
        <div className={d.head}>
          <h1>Замовлення №{o.number}</h1>
          <Badge tone={info.tone} icon={<Icon name={info.icon} />}>
            {info.label}
          </Badge>
        </div>
        <p className={p.muted} style={{ marginTop: 4 }}>
          {isMaster ? `Замовник: ${o.customer?.name ?? 'без імені'}` : `Майстер: ${o.master.name}, ${o.master.district}`} · створено{' '}
          {date(o.createdAt)}
        </p>

        {platform && <Progress order={o} />}

        <div className={s.layout}>
          <div className={d.main}>
            {isMaster ? <MasterActions order={o} /> : <CustomerActions order={o} />}
            {o.act && (o.status === 'ACT_SUBMITTED' || o.status === 'COMPLETED') && <ActView act={o.act} order={o} photos={o.updates.flatMap((u) => u.photos ?? [])} />}
            <div className={p.panel}>
              <h2 className={`${d.h2} ${d.journalTitle}`}>Журнал угоди</h2>
              <ol className={s.timeline}>
                {o.updates.map((u, i) => {
                  const open = u.kind === 'ACT_RETURNED' && !fixedAfter(o, i);
                  return (
                    <li key={u.id} className={open ? s.now : s.done}>
                      <i>{!open && <Icon name={u.kind === 'STAGE' ? 'camera' : 'check'} size={14} />}</i>
                      <div>
                        <strong>{updateTitle[u.kind]}</strong>
                        {u.text && <p className={d.updText}>{u.text}</p>}
                      {u.photos?.length > 0 && <PhotoGallery photos={u.photos} />}
                        {u.kind === 'ACT_RETURNED' && (
                          <div className={d.commentStatus}>
                            {open ? (
                              <Badge tone="warn" icon={<Icon name="clock" />}>
                                Коментар: чекає виправлення
                              </Badge>
                            ) : (
                              <Badge tone="ok" icon={<Icon name="check" />}>
                                Коментар: виправлено, акт надіслано знову
                              </Badge>
                            )}
                          </div>
                        )}
                        <span>{dateTime(u.createdAt)}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <aside className={p.panel}>
            <h3>{isMaster ? (o.customer?.name ?? 'Замовник') : o.master.name}</h3>
            <p className={p.muted}>{isMaster ? 'Замовник' : o.master.district}</p>
            {o.phone && (
              <>
                <div className={p.muted} style={{ fontSize: 14 }}>
                  Телефон майстра
                </div>
                <div className={s.phone}>{o.phone}</div>
                <p className={p.muted} style={{ fontSize: 14 }}>
                  У демо-версії номер частково приховано.
                </p>
              </>
            )}
            <dl className={d.sum}>
              <div>
                <dt>Ціна майстра</dt>
                <dd>{uah(o.price)}</dd>
              </div>
              {o.serviceFee > 0 && (
                <div>
                  <dt>Сервісний збір</dt>
                  <dd>{uah(o.serviceFee)}</dd>
                </div>
              )}
              <div className={d.total}>
                <dt>{isMaster && platform ? 'Оплатив замовник' : 'Разом'}</dt>
                <dd>{uah(o.total)}</dd>
              </div>
              {isMaster && platform && (
                <div className={d.total}>
                  <dt>{o.paidOutAt ? 'Виплачено вам' : 'Буде виплачено вам'}</dt>
                  <dd>{uah(o.price)}</dd>
                </div>
              )}
            </dl>
            <h4 className={d.h4}>Завдання</h4>
            <p style={{ margin: 0 }}>{o.description}</p>
            {o.area && <p className={p.muted}>Площа: {o.area} м²</p>}
          </aside>
        </div>
      </div>
    </section>
  );
}

function Progress({ order }: { order: OrderDetails }) {
  // Оплата вже відбулась, тож поки майстер не надіслав акт, поточний крок це роботи.
  const current = {
    HELD: 1,
    IN_PROGRESS: 1,
    ACT_SUBMITTED: 2,
    COMPLETED: 4,
    DIRECT: 0,
  }[order.status];
  return (
    <ol className={d.progress} aria-label="Етапи безпечної угоди">
      {flow.map((f, i) => {
        const state = i < current ? 'done' : i === current ? 'now' : 'next';
        return (
          <li key={f.status} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
            <b>{state === 'done' ? <Icon name="check" size={14} /> : i + 1}</b>
            {f.label}
          </li>
        );
      })}
    </ol>
  );
}

function Notice({ tone, icon, children }: { tone: 'ok' | 'warn'; icon: 'lock' | 'info' | 'clock' | 'check' | 'doc'; children: ReactNode }) {
  return (
    <div className={`${s.notice} ${tone === 'ok' ? s.ok : s.warn}`} role="status" style={{ marginBottom: 0 }}>
      <Icon name={icon} />
      <div>{children}</div>
    </div>
  );
}

// коментар повернення вважаємо виправленим, коли після нього майстер знову надіслав акт
const fixedAfter = (o: OrderDetails, i: number) => o.updates.slice(i + 1).some((u) => u.kind === 'ACT_SUBMITTED');
const lastReturn = (o: OrderDetails) => {
  const i = o.updates.map((u) => u.kind).lastIndexOf('ACT_RETURNED');
  return i >= 0 && !fixedAfter(o, i) ? o.updates[i].text : null;
};

// ---------- Майстер ----------
function MasterActions({ order: o }: { order: OrderDetails }) {
  const act = useOrderAction(o.id);
  const track = useTrack();
  const [showAct, setShowAct] = useState(false);

  if (o.status === 'DIRECT')
    return (
      <Notice tone="warn" icon="info">
        <strong>Замовник обрав пряму домовленість.</strong> Платформа не утримує кошти, акт і угода в історії не формуються.
      </Notice>
    );

  if (o.status === 'HELD')
    return (
      <div className={`${p.panel} ${d.action}`}>
        <Notice tone="ok" icon="lock">
          <strong>Кошти надійшли на утримання: {uah(o.total)}.</strong> Гроші захищені до підписання акта. Ви отримаєте {uah(o.price)} після
          підпису замовника.
        </Notice>
        <p>Підтвердіть, що готові приступити до роботи. Замовник побачить це в журналі угоди.</p>
        <Button
          variant="dark"
          disabled={act.isPending}
          onClick={() => {
            track('master_ready', { order: o.number });
            act.mutate({ path: 'ready' });
          }}
        >
          <Icon name="check" size={18} /> Готовий приступити до роботи
        </Button>
      </div>
    );

  if (o.status === 'IN_PROGRESS') {
    const returned = lastReturn(o);
    return (
      <div className={d.main}>
        {returned && (
          <Notice tone="warn" icon="info">
            <strong>Замовник повернув акт:</strong> {returned}
            <br />
            Статус коментаря: чекає виправлення. Після повторного надсилання акта він стане виправленим.
          </Notice>
        )}
        {showAct ? <ActForm order={o} onCancel={() => setShowAct(false)} /> : <StageForm order={o} onFinish={() => setShowAct(true)} />}
      </div>
    );
  }

  if (o.status === 'ACT_SUBMITTED')
    return (
      <Notice tone="warn" icon="doc">
        <strong>Акт надіслано замовнику.</strong> Після підпису вам автоматично виплатять {uah(o.price)}.
      </Notice>
    );

  return (
    <Notice tone="ok" icon="check">
      <strong>Акт підписано, вам виплачено {uah(o.price)}.</strong> Угода з актом додана в історію вашого профілю.{' '}
      <Link to={`/masters/${o.master.slug}`}>Переглянути профіль</Link>
    </Notice>
  );
}

function StageForm({ order: o, onFinish }: { order: OrderDetails; onFinish: () => void }) {
  const act = useOrderAction(o.id);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const stages = o.updates.filter((u) => u.kind === 'STAGE').length;
  const ready = text.trim().length >= 3 || photos.length > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    act.mutate(
      { path: 'stages', body: { text: text.trim() || undefined, photos: photos.map(({ phase, dataUrl }) => ({ phase, dataUrl })) } },
      {
        onSuccess: () => {
          setText('');
          setPhotos([]);
        },
      },
    );
  };

  return (
    <div className={`${p.panel} ${d.action}`}>
      <h2 className={d.h2}>Хід робіт</h2>
      <p className={p.muted} style={{ margin: 0 }}>
        Додавайте етапи, щоб замовник бачив, що зроблено. Зараз у журналі {stages} {plural(stages, ['етап', 'етапи', 'етапів'])}.
      </p>
      <form className={d.form} onSubmit={submit}>
        <Field id="stage" label="Що зроблено" hint="Наприклад: демонтаж старої плитки, вивіз сміття">
          <textarea
            id="stage"
            className={fieldClass}
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            aria-describedby="stage-hint"
          />
        </Field>
        <PhotoPicker value={photos} onChange={setPhotos} />
        {act.isError && <p className={d.error}>Не вдалося додати етап. Спробуйте ще раз.</p>}
        <div className={d.buttons}>
          <Button type="submit" variant="secondary" disabled={act.isPending || !ready}>
            Додати етап
          </Button>
          <Button type="button" variant="dark" onClick={onFinish}>
            <Icon name="doc" size={18} /> Завершити й скласти акт
          </Button>
        </div>
      </form>
    </div>
  );
}

function ActForm({ order: o, onCancel }: { order: OrderDetails; onCancel: () => void }) {
  const act = useOrderAction(o.id);
  const track = useTrack();
  const stages = o.updates.filter((u) => u.kind === 'STAGE' && u.text).map((u) => u.text as string);
  const [f, setF] = useState({
    // після повернення акта дописуємо етапи, яких у ньому ще немає
    worksDone: o.act ? [o.act.worksDone, ...stages.filter((l) => !o.act!.worksDone.includes(l))].join('\n') : stages.join('\n'),
    materials: o.act?.materials ?? '',
    area: String(o.act?.area ?? o.area ?? ''),
    warrantyMonths: String(o.act?.warrantyMonths ?? 12),
  });
  const short = f.worksDone.trim().length < 10;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (short) return;
    track('act_submit', { order: o.number });
    act.mutate({
      path: 'act',
      body: {
        worksDone: f.worksDone,
        materials: f.materials || undefined,
        area: f.area ? Number(f.area) : undefined,
        warrantyMonths: Number(f.warrantyMonths) || 0,
      },
    });
  };

  return (
    <form className={`${p.panel} ${d.action}`} onSubmit={submit}>
      <h2 className={d.h2}>Акт виконаних робіт</h2>
      <p className={p.muted} style={{ margin: 0 }}>
        Сума в акті: {uah(o.price)}, як у замовленні. Після підпису замовника гроші надійдуть вам.
      </p>
      <div className={d.form}>
        <Field id="act-works" label="Виконані роботи" error={short && f.worksDone ? 'Опишіть роботи докладніше' : undefined}>
          <textarea
            id="act-works"
            className={fieldClass}
            rows={6}
            value={f.worksDone}
            onChange={(e) => setF({ ...f, worksDone: e.target.value })}
          />
        </Field>
        <Field id="act-mat" label="Матеріали" hint="Необовʼязково">
          <input
            id="act-mat"
            className={fieldClass}
            value={f.materials}
            onChange={(e) => setF({ ...f, materials: e.target.value })}
            aria-describedby="act-mat-hint"
          />
        </Field>
        <div className={d.row2}>
          <Field id="act-area" label="Площа, м²">
            <input
              id="act-area"
              className={fieldClass}
              inputMode="numeric"
              value={f.area}
              onChange={(e) =>
                setF({
                  ...f,
                  area: e.target.value.replace(/\D/g, '').slice(0, 3),
                })
              }
            />
          </Field>
          <Field id="act-war" label="Гарантія, місяців">
            <select
              id="act-war"
              className={fieldClass}
              value={f.warrantyMonths}
              onChange={(e) => setF({ ...f, warrantyMonths: e.target.value })}
            >
              {[0, 3, 6, 12, 24].map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? 'Без гарантії' : m}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className={d.buttons}>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Назад до етапів
          </Button>
          <Button type="submit" variant="dark" disabled={act.isPending || short}>
            Надіслати акт замовнику
          </Button>
        </div>
      </div>
    </form>
  );
}

// ---------- Замовник ----------
function CustomerActions({ order: o }: { order: OrderDetails }) {
  if (o.status === 'DIRECT')
    return (
      <Notice tone="warn" icon="info">
        <strong>Ви домовляєтесь з майстром напряму.</strong> Платформа не утримує гроші, а угода не зʼявиться в історії майстра.
      </Notice>
    );
  if (o.status === 'HELD')
    return (
      <Notice tone="ok" icon="lock">
        <strong>Оплату прийнято.</strong> Гроші утримуються до підписання акта. Чекаємо, поки майстер підтвердить готовність. Демо-версія:
        кошти не списано.
      </Notice>
    );
  if (o.status === 'IN_PROGRESS' && lastReturn(o))
    return (
      <Notice tone="warn" icon="info">
        <strong>Ви повернули акт:</strong> {lastReturn(o)}
        <br />
        Статус коментаря: чекає виправлення. Майстер бачить його й надішле акт знову.
      </Notice>
    );
  if (o.status === 'IN_PROGRESS')
    return (
      <Notice tone="ok" icon="clock">
        <strong>Майстер працює.</strong> Етапи робіт зʼявляються в журналі угоди. Гроші й далі утримуються.
      </Notice>
    );
  if (o.status === 'ACT_SUBMITTED') return <ConfirmAct order={o} />;
  return (
    <>
      <Notice tone="ok" icon="check">
        <strong>Акт підписано.</strong> Майстру виплачено {uah(o.price)}, угода зʼявилась у його історії.
      </Notice>
      {o.paymentMethod === 'PLATFORM' && (
        <div className={d.sharePanel}>
          <div>
            <strong>Порадити майстра друзям</strong>
            <p>
              Друзі побачать цю угоду в профілі майстра, а після публікації і ваш відгук з вашим імʼям. Для інших відгук лишається анонімним.{' '}
              <Link to="/friends">Ваші друзі</Link>
            </p>
          </div>
          <ShareSwitch
            deal={{
              id: o.id,
              share: !!o.shareWithFriends,
              review: !o.review?.writtenAt ? 'none' : o.review.published ? 'published' : 'waiting',
            }}
          />
        </div>
      )}
      {o.review && <ReviewPanel order={o} review={o.review} />}
    </>
  );
}

function ConfirmAct({ order: o }: { order: OrderDetails }) {
  const act = useOrderAction(o.id);
  const track = useTrack();
  const [returning, setReturning] = useState(false);
  const [comment, setComment] = useState('');

  const confirm = (e: FormEvent) => {
    e.preventDefault();
    track('act_confirm', { order: o.number });
    act.mutate({ path: 'act/confirm' });
  };
  const sendBack = (e: FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) return;
    track('act_return', { order: o.number });
    act.mutate({ path: 'act/return', body: { comment } });
  };

  if (returning)
    return (
      <form className={`${p.panel} ${d.action}`} onSubmit={sendBack}>
        <h2 className={d.h2}>Повернути акт на доопрацювання</h2>
        <Field id="ret" label="Що потрібно виправити">
          <textarea id="ret" className={fieldClass} value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
        <div className={d.buttons}>
          <Button type="button" variant="secondary" onClick={() => setReturning(false)}>
            Скасувати
          </Button>
          <Button type="submit" variant="dark" disabled={act.isPending || comment.trim().length < 3}>
            Повернути майстру
          </Button>
        </div>
      </form>
    );

  return (
    <form className={`${p.panel} ${d.action}`} onSubmit={confirm}>
      <h2 className={d.h2}>Перевірте роботу й підпишіть акт</h2>
      <p className={p.muted} style={{ margin: 0 }}>
        Після підпису майстру виплатять {uah(o.price)}, а угода з актом зʼявиться в його історії.
      </p>
      <p className={p.muted} style={{ margin: 0 }}>
        Відгук можна буде залишити через тиждень після підпису, коли стане видно, як робота поводиться в побуті.
      </p>
      <div className={d.buttons}>
        <Button type="button" variant="secondary" onClick={() => setReturning(true)}>
          Повернути на доопрацювання
        </Button>
        <Button type="submit" variant="dark" disabled={act.isPending}>
          Підписати акт
        </Button>
      </div>
    </form>
  );
}

// рядки акта без дефісів-маркерів на початку
const workLines = (t: string) =>
  t
    .split('\n')
    .map((l) => l.replace(/^\s*[-–—•*]\s*/, '').trim())
    .filter(Boolean);

export function ActView({
  act,
  order,
  compact,
  photos = [],
}: {
  act: Act;
  photos?: StagePhoto[];
  order: {
    number: number;
    master: { name: string };
    customer?: { name: string } | null;
  };
  compact?: boolean;
}) {
  return (
    <article className={`${d.act} ${compact ? d.compact : ''}`} aria-label={`Акт до замовлення ${order.number}`}>
      <header>
        <div>
          {!compact && <strong>Акт виконаних робіт №{order.number}</strong>}
          <span>Складено {dateTime(act.submittedAt)}</span>
        </div>
        {act.confirmedAt ? (
          <Badge tone="ok" icon={<Icon name="check" />}>
            Підписано {date(act.confirmedAt)}
          </Badge>
        ) : (
          <Badge tone="warn" icon={<Icon name="clock" />}>
            Чекає підпису
          </Badge>
        )}
      </header>
      <dl>
        <div>
          <dt>Виконавець</dt>
          <dd>{order.master.name}</dd>
        </div>
        {order.customer && (
          <div>
            <dt>Замовник</dt>
            <dd>{order.customer.name}</dd>
          </div>
        )}
        <div className={d.wide}>
          <dt>Виконані роботи</dt>
          <dd>
            <ul className={d.works}>
              {workLines(act.worksDone).map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </dd>
        </div>
        {act.materials && (
          <div className={d.wide}>
            <dt>Матеріали</dt>
            <dd>{act.materials}</dd>
          </div>
        )}
        {act.area && (
          <div>
            <dt>Площа</dt>
            <dd>{act.area} м²</dd>
          </div>
        )}
        <div>
          <dt>Гарантія</dt>
          <dd>
            {act.warrantyMonths ? `${act.warrantyMonths} ${plural(act.warrantyMonths, ['місяць', 'місяці', 'місяців'])}` : 'Без гарантії'}
          </dd>
        </div>
        <div>
          <dt>Сума робіт</dt>
          <dd>{uah(act.amount)}</dd>
        </div>
      </dl>
      {photos.length > 0 && (
        <div className={d.actPhotos}>
          <h4 className={d.h4}>Фото робіт</h4>
          <PhotoGallery photos={photos} />
        </div>
      )}
    </article>
  );
}
