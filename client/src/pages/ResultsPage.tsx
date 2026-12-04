import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { http, qs } from '@/shared/api/http';
import { Button } from '@/shared/ui/Button';
import { fieldClass } from '@/shared/ui/Field';
import p from './Page.module.scss';

interface Row {
  sessionId: string;
  participant: string | null;
  startedAt: string;
  events: number;
  mastersOpened: string[];
  catalogOrder: string[] | null;
  paymentSelections: number;
  chosenMaster: string | null;
  paymentMethod: 'PLATFORM' | 'DIRECT' | null;
  price: number | null;
  secondsToOrder: number | null;
  timeline: { t: number; type: string; path: string | null; payload: unknown }[];
}
interface Results {
  summary: { sessions: number; withParticipant: number; finished: number; platform: number; direct: number; platformShare: number | null };
  rows: Row[];
}

// Службова сторінка для протоколу тестування. Не входить у меню сайту.
export function ResultsPage() {
  const [key, setKey] = useState(() => new URLSearchParams(location.search).get('key') ?? sessionStorage.getItem('tm-results-key') ?? '');
  const [input, setInput] = useState(key);
  const [onlyCoded, setOnlyCoded] = useState(true);
  const { data, isError, refetch, isFetching } = useQuery({
    queryKey: ['results', key],
    queryFn: () => http<Results>(`/results${qs({ key })}`),
    enabled: !!key,
    retry: false,
  });

  const rows = data?.rows.filter((r) => !onlyCoded || r.participant) ?? [];

  return (
    <div className="wrap" style={{ padding: '32px 20px' }}>
      <h1 style={{ fontSize: '2rem' }}>Результати тестування</h1>
      <form
        style={{ display: 'flex', gap: 8, maxWidth: 520, marginBottom: 24 }}
        onSubmit={(e) => {
          e.preventDefault();
          sessionStorage.setItem('tm-results-key', input);
          setKey(input);
        }}
      >
        <label className="visually-hidden" htmlFor="rk">
          Ключ доступу
        </label>
        <input id="rk" className={fieldClass} type="password" placeholder="Ключ доступу" value={input} onChange={(e) => setInput(e.target.value)} />
        <Button type="submit" variant="dark">
          Показати
        </Button>
      </form>
      {isError && <p style={{ color: '#b42318' }}>Невірний ключ або сервер недоступний.</p>}
      {data && (
        <>
          <div className={p.grid3} style={{ marginBottom: 24 }}>
            <div className={p.panel}>
              <div className={p.muted}>Сесій з кодом учасника</div>
              <strong style={{ fontSize: 28 }}>{data.summary.withParticipant}</strong> <span className={p.muted}>з {data.summary.sessions}</span>
            </div>
            <div className={p.panel}>
              <div className={p.muted}>Оформили замовлення</div>
              <strong style={{ fontSize: 28 }}>{data.summary.finished}</strong>
            </div>
            <div className={p.panel}>
              <div className={p.muted}>Обрали оплату через платформу</div>
              <strong style={{ fontSize: 28 }}>
                {data.summary.platform} з {data.summary.finished}
              </strong>{' '}
              {data.summary.platformShare != null && <span className={p.muted}>({data.summary.platformShare}%)</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
            <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={onlyCoded} onChange={(e) => setOnlyCoded(e.target.checked)} /> Лише сесії з кодом учасника
            </label>
            <Button size="sm" variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              Оновити
            </Button>
            <a href={`/api/results.csv${qs({ key })}`} style={{ fontWeight: 600 }}>
              Завантажити CSV
            </a>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, background: '#fff' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid #e2ded4' }}>
                  {['Учасник', 'Початок', 'Порядок у каталозі', 'Відкривав профілі', 'Обраний майстер', 'Оплата', 'Перемикань', 'Час до замовлення'].map((h) => (
                    <th key={h} style={{ padding: 12 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.sessionId} style={{ borderBottom: '1px solid #e2ded4', verticalAlign: 'top' }}>
                    <td style={{ padding: 12, fontWeight: 600 }}>{r.participant ?? '–'}</td>
                    <td style={{ padding: 12 }}>{new Date(r.startedAt).toLocaleString('uk-UA')}</td>
                    <td style={{ padding: 12 }}>{r.catalogOrder?.join(', ') ?? '–'}</td>
                    <td style={{ padding: 12 }}>{r.mastersOpened.join(', ') || '–'}</td>
                    <td style={{ padding: 12 }}>{r.chosenMaster ?? '–'}</td>
                    <td style={{ padding: 12 }}>{r.paymentMethod === 'PLATFORM' ? 'Через платформу' : r.paymentMethod === 'DIRECT' ? 'Напряму' : '–'}</td>
                    <td style={{ padding: 12 }}>{r.paymentSelections}</td>
                    <td style={{ padding: 12 }}>{r.secondsToOrder != null ? `${Math.floor(r.secondsToOrder / 60)} хв ${r.secondsToOrder % 60} с` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.map((r) => (
            <details key={r.sessionId} style={{ marginTop: 12 }}>
              <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Хронологія: {r.participant ?? r.sessionId}</summary>
              <ol style={{ fontSize: 14, color: '#5b6474' }}>
                {r.timeline.map((e, i) => (
                  <li key={i}>
                    {e.t} с · {e.type} · {e.path} {e.payload ? JSON.stringify(e.payload) : ''}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </>
      )}
    </div>
  );
}
