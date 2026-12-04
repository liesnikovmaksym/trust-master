import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { useCategories, useDistricts, useMasters, useFriendMasters } from '@/shared/api/queries';
import { useAppSelector } from '@/app/hooks';
import { useTrack } from '@/features/session/useTrack';
import { MasterCard } from '@/features/catalog/MasterCard';
import { Field, fieldClass } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { seededShuffle } from '@/shared/lib/shuffle';
import { plural } from '@/shared/lib/format';
import type { MasterSummary } from '@/shared/api/types';
import p from './Page.module.scss';
import s from './CatalogPage.module.scss';

type Sort = 'recommended' | 'rating' | 'deals' | 'price';

const sorters: Record<Exclude<Sort, 'recommended'>, (a: MasterSummary, b: MasterSummary) => number> = {
  rating: (a, b) => (b.starRating ?? 0) - (a.starRating ?? 0),
  deals: (a, b) => b.stats.dealsConfirmed - a.stats.dealsConfirmed,
  price: (a, b) => a.priceFrom - b.priceFrom,
};

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const district = params.get('district') ?? '';
  const sort = (params.get('sort') as Sort) || 'recommended';
  const confirmedOnly = params.get('confirmed') === '1';

  const seed = useAppSelector((st) => st.session.seed);
  const track = useTrack();
  const { data: cats } = useCategories();
  const { data: districts } = useDistricts();
  const { data, isLoading, isError } = useMasters({ category, district });
  const user = useAppSelector((st) => st.auth.user);
  const { data: friendMasters } = useFriendMasters(user?.role === 'CUSTOMER' ? user.id : undefined);
  const recs = useMemo(() => new Map((friendMasters ?? []).map((f) => [f.slug, f.friends])), [friendMasters]);

  const list = useMemo(() => {
    if (!data) return [];
    // Рекомендований порядок перемішується для кожного учасника окремо
    let arr = seededShuffle(data, seed);
    if (sort !== 'recommended') arr = [...arr].sort(sorters[sort]);
    // майстрів, яких рекомендують друзі, піднімаємо вгору (стабільно, решта порядку не змінюється)
    else if (recs.size) arr = [...arr].sort((a, b) => Number(recs.has(b.slug)) - Number(recs.has(a.slug)));
    if (confirmedOnly) arr = arr.filter((m) => m.stats.dealsConfirmed > 0);
    return arr;
  }, [data, seed, sort, confirmedOnly, recs]);

  const lastLogged = useRef('');
  useEffect(() => {
    if (!data) return;
    const key = list.map((m) => m.slug).join(',');
    if (key === lastLogged.current) return;
    lastLogged.current = key;
    track('catalog_order', { order: list.map((m) => m.slug), category, district, sort, confirmedOnly });
  }, [list, data, category, district, sort, confirmedOnly, track]);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
    track('filter_change', { [k]: v });
  };

  const catName = cats?.find((c) => c.slug === category)?.name;

  return (
    <section className={p.sectionTight}>
      <div className="wrap">
        <div className={p.head}>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>{catName ? `Майстри: ${catName.toLowerCase()}` : 'Усі майстри'}</h1>
        </div>

        <div className={s.filters}>
          <Field id="f-cat" label="Вид робіт">
            <select id="f-cat" className={fieldClass} value={category} onChange={(e) => set('category', e.target.value)}>
              <option value="">Усі</option>
              {cats?.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="f-district" label="Район">
            <select id="f-district" className={fieldClass} value={district} onChange={(e) => set('district', e.target.value)}>
              <option value="">Увесь Київ</option>
              {districts?.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
          <Field id="f-sort" label="Сортування">
            <select id="f-sort" className={fieldClass} value={sort} onChange={(e) => set('sort', e.target.value === 'recommended' ? '' : e.target.value)}>
              <option value="recommended">Рекомендовані</option>
              <option value="rating">За рейтингом</option>
              <option value="deals">За кількістю підтверджених угод</option>
              <option value="price">Спочатку дешевші</option>
            </select>
          </Field>
          <label className={s.check}>
            <input type="checkbox" checked={confirmedOnly} onChange={(e) => set('confirmed', e.target.checked ? '1' : '')} />
            Лише з підтвердженими угодами
          </label>
        </div>

        {isLoading && <p className={s.count}>Завантаження...</p>}
        {isError && <p className={s.count}>Не вдалося завантажити майстрів.</p>}
        {data && (
          <p className={s.count} aria-live="polite">
            Знайдено {list.length} {plural(list.length, ['майстра', 'майстри', 'майстрів'])}
          </p>
        )}

        {data && list.length === 0 ? (
          <div className={s.empty}>
            <h3>За цими умовами майстрів немає</h3>
            <p className={p.muted}>Спробуйте інший район або вид робіт.</p>
            <Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Скинути фільтри
            </Button>
          </div>
        ) : (
          <div className={p.grid3}>
            {list.map((m, i) => (
              <MasterCard
                key={m.id}
                m={m}
                friends={recs.get(m.slug)}
                onOpen={() => track('master_open', { slug: m.slug, position: i + 1, from: 'catalog', friendRec: recs.has(m.slug) })}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
