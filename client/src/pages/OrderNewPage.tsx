import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useCreateOrder, useMaster, useQuote } from '@/shared/api/queries';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { resetDraft, startDraft, updateDraft } from '@/features/order/orderSlice';
import { useTrack } from '@/features/session/useTrack';
import { Field, fieldClass } from '@/shared/ui/Field';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { uah } from '@/shared/lib/format';
import type { PaymentMethod } from '@/shared/api/types';
import p from './Page.module.scss';
import s from './OrderNewPage.module.scss';

const dates = () => {
  const out: { value: string; label: string }[] = [{ value: '', label: 'Будь-коли найближчим часом' }];
  const d = new Date();
  for (let i = 1; i <= 14; i++) {
    const x = new Date(d.getTime() + i * 86_400_000);
    out.push({
      value: x.toISOString().slice(0, 10),
      label: x.toLocaleDateString('uk-UA', { weekday: 'short', day: 'numeric', month: 'long' }),
    });
  }
  return out;
};

export function OrderNewPage() {
  const { slug = '' } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const track = useTrack();
  const draft = useAppSelector((st) => st.order);
  const sessionId = useAppSelector((st) => st.session.id);
  const user = useAppSelector((st) => st.auth.user);
  const { data: m, isError } = useMaster(slug);
  const price = Number(draft.price) || undefined;
  const { data: q } = useQuote(price);
  const create = useCreateOrder();
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    dispatch(startDraft(slug));
  }, [dispatch, slug]);

  const set = (patch: Parameters<typeof updateDraft>[0]) => dispatch(updateDraft(patch));

  const toPayment = (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (draft.description.trim().length < 3) err.description = 'Опишіть роботу кількома словами';
    if (!price || price < 100) err.price = 'Вкажіть вартість робіт, від 100 грн';
    setErrors(err);
    if (Object.keys(err).length) return;
    track('order_details_done', { slug, price, area: draft.area || null });
    set({ step: 2 });
    window.scrollTo(0, 0);
  };

  const choose = (method: PaymentMethod) => {
    set({ paymentMethod: method });
    track('payment_select', { method, slug, price });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.paymentMethod || !sessionId || !price) return;
    track('order_submit', { method: draft.paymentMethod, slug, price });
    const res = await create.mutateAsync({
      sessionId,
      masterSlug: slug,
      description: draft.description.trim(),
      area: draft.area ? Number(draft.area) : undefined,
      price,
      preferredDate: draft.preferredDate || undefined,
      paymentMethod: draft.paymentMethod,
    });
    dispatch(resetDraft());
    navigate(`/orders/${res.id}`, { replace: true });
  };

  if (isError)
    return (
      <div className={`wrap ${p.sectionTight}`}>
        <h1>Майстра не знайдено</h1>
        <Link to="/catalog" className={p.back}>
          До каталогу
        </Link>
      </div>
    );

  if (user?.role !== 'CUSTOMER')
    return (
      <section className={p.sectionTight}>
        <div className="wrap" style={{ maxWidth: 640 }}>
          <Link to={`/masters/${slug}`} className={p.back}>
            <Icon name="back" size={18} /> До профілю майстра
          </Link>
          <div className={p.panel} style={{ marginTop: 8 }}>
            {user ? (
              <>
                <h1 style={{ fontSize: '1.8rem' }}>Замовлення оформлює замовник</h1>
                <p className={p.muted}>Ви увійшли як майстер. Щоб оформити роботу, увійдіть в акаунт замовника.</p>
              </>
            ) : (
              <>
                <h1 style={{ fontSize: '1.8rem' }}>Увійдіть, щоб оформити замовлення</h1>
                <p className={p.muted}>Акаунт замовника потрібен, щоб бачити хід робіт і підписати акт.</p>
                <ButtonLink to={`/login?next=/order/${slug}`}>Увійти або зареєструватися</ButtonLink>
              </>
            )}
          </div>
        </div>
      </section>
    );

  const submitLabel =
    draft.paymentMethod === 'PLATFORM' && q
      ? `Оплатити ${uah(q.total)}`
      : draft.paymentMethod === 'DIRECT'
        ? 'Отримати телефон майстра'
        : 'Оберіть спосіб оплати';

  return (
    <section className={p.sectionTight}>
      <div className="wrap">
        {draft.step === 1 ? (
          <Link to={`/masters/${slug}`} className={p.back}>
            <Icon name="back" size={18} /> До профілю майстра
          </Link>
        ) : (
          <button type="button" className={p.back} style={{ border: 0, background: 'none', cursor: 'pointer', padding: 0 }} onClick={() => { set({ step: 1 }); track('order_back_to_details'); }}>
            <Icon name="back" size={18} /> Змінити деталі
          </button>
        )}

        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', marginTop: 8 }}>Замовлення роботи</h1>

        <ol className={s.stepper}>
          <li aria-current={draft.step === 1 ? 'step' : undefined}>
            <b>1</b> Деталі
          </li>
          <li aria-current={draft.step === 2 ? 'step' : undefined}>
            <b>2</b> Оплата
          </li>
        </ol>

        <div className={s.layout}>
          {draft.step === 1 ? (
            <form className={s.form} onSubmit={toPayment} noValidate>
              <Field id="o-desc" label="Що потрібно зробити" error={errors.description} hint="Наприклад: покласти плитку на підлогу і стіни у ванній">
                <textarea
                  id="o-desc"
                  className={fieldClass}
                  value={draft.description}
                  onChange={(e) => set({ description: e.target.value })}
                  aria-invalid={!!errors.description}
                  aria-describedby={errors.description ? 'o-desc-error' : 'o-desc-hint'}
                />
              </Field>
              <div className={s.row2}>
                <Field id="o-area" label="Площа, м²" hint="Необовʼязково">
                  <input
                    id="o-area"
                    className={fieldClass}
                    inputMode="numeric"
                    value={draft.area}
                    onChange={(e) => set({ area: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                    aria-describedby="o-area-hint"
                  />
                </Field>
                <Field id="o-price" label="Вартість робіт, грн" error={errors.price} hint="Сума, про яку домовились з майстром">
                  <input
                    id="o-price"
                    className={fieldClass}
                    inputMode="numeric"
                    value={draft.price}
                    onChange={(e) => set({ price: e.target.value.replace(/\D/g, '').slice(0, 7) })}
                    aria-invalid={!!errors.price}
                    aria-describedby={errors.price ? 'o-price-error' : 'o-price-hint'}
                  />
                </Field>
              </div>
              <Field id="o-date" label="Коли почати">
                <select id="o-date" className={fieldClass} value={draft.preferredDate} onChange={(e) => set({ preferredDate: e.target.value })}>
                  {dates().map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className={s.actions}>
                <span />
                <Button type="submit" variant="dark">
                  Далі: спосіб оплати <Icon name="arrow" size={18} />
                </Button>
              </div>
            </form>
          ) : (
            <form className={s.form} onSubmit={submit}>
              <fieldset className={s.fieldset}>
                <legend>Як ви розрахуєтесь з майстром?</legend>

                <label className={s.option}>
                  <input type="radio" name="pay" value="PLATFORM" checked={draft.paymentMethod === 'PLATFORM'} onChange={() => choose('PLATFORM')} />
                  <span className={s.optTitle}>Оплата через TrustMaster</span>
                  <span className={s.optSum}>{q ? uah(q.total) : '...'}</span>
                  <ul className={s.optList}>
                    <li>Ціна майстра {price ? uah(price) : ''} + сервісний збір 5% {q ? `(${uah(q.serviceFee)})` : ''}</li>
                    <li>Гроші утримуються до підписання акта</li>
                    <li>Угода зʼявиться в історії майстра</li>
                  </ul>
                </label>

                <label className={s.option}>
                  <input type="radio" name="pay" value="DIRECT" checked={draft.paymentMethod === 'DIRECT'} onChange={() => choose('DIRECT')} />
                  <span className={s.optTitle}>Домовитися з майстром напряму</span>
                  <span className={s.optSum}>{price ? uah(price) : '...'}</span>
                  <ul className={s.optList}>
                    <li>Без сервісного збору</li>
                    <li>Ви отримаєте телефон майстра і розрахуєтесь з ним самі</li>
                    <li>Платформа не утримує гроші й не розглядає спори</li>
                  </ul>
                </label>
              </fieldset>

              <div className={s.demo}>Демо-версія: гроші не списуються, телефон майстра частково приховано.</div>

              {create.isError && <p style={{ color: '#b42318', margin: 0 }}>Не вдалося оформити замовлення. Спробуйте ще раз.</p>}

              <Button type="submit" block disabled={!draft.paymentMethod || create.isPending}>
                {create.isPending ? 'Оформлюємо...' : submitLabel}
              </Button>
            </form>
          )}

          <aside className={s.summary} aria-label="Підсумок замовлення">
            <strong style={{ color: '#14213d' }}>Ваше замовлення</strong>
            <dl>
              <div>
                <dt>Майстер</dt>
                <dd>{m?.name ?? '...'}</dd>
              </div>
              <div>
                <dt>Вид робіт</dt>
                <dd>{m?.category.name ?? '...'}</dd>
              </div>
              {price && (
                <div>
                  <dt>Ціна майстра</dt>
                  <dd>{uah(price)}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>
      </div>
    </section>
  );
}
