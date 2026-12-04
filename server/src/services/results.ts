import { prisma } from '../lib/prisma.js';

// Зведення по кожній сесії тестування. Нічого не домислює: лише те, що записано в подіях і замовленнях.
export async function buildResults() {
  const sessions = await prisma.testSession.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      events: { orderBy: { createdAt: 'asc' } },
      orders: { orderBy: { createdAt: 'asc' }, include: { master: { select: { name: true, slug: true } } } },
    },
  });

  const rows = sessions.map((s) => {
    const start = s.createdAt.getTime();
    const firstOrder = s.orders[0];
    const opened = s.events
      .filter((e) => e.type === 'master_view')
      .map((e) => (e.payload as { slug?: string } | null)?.slug)
      .filter(Boolean) as string[];
    const methodSwitches = s.events.filter((e) => e.type === 'payment_select').length;
    const catalogOrder = (s.events.find((e) => e.type === 'catalog_order')?.payload as { order?: string[] } | null)?.order;
    return {
      sessionId: s.id,
      participant: s.participant,
      startedAt: s.createdAt.toISOString(),
      events: s.events.length,
      mastersOpened: [...new Set(opened)],
      catalogOrder: catalogOrder ?? null,
      paymentSelections: methodSwitches,
      chosenMaster: firstOrder?.master.name ?? null,
      chosenMasterSlug: firstOrder?.master.slug ?? null,
      paymentMethod: firstOrder?.paymentMethod ?? null,
      price: firstOrder?.price ?? null,
      secondsToOrder: firstOrder ? Math.round((firstOrder.createdAt.getTime() - start) / 1000) : null,
      timeline: s.events.map((e) => ({
        t: Math.round((e.createdAt.getTime() - start) / 1000),
        type: e.type,
        path: e.path,
        payload: e.payload,
      })),
    };
  });

  const finished = rows.filter((r) => r.paymentMethod);
  const platform = finished.filter((r) => r.paymentMethod === 'PLATFORM').length;
  return {
    summary: {
      sessions: rows.length,
      withParticipant: rows.filter((r) => r.participant).length,
      finished: finished.length,
      platform,
      direct: finished.length - platform,
      platformShare: finished.length ? Math.round((platform / finished.length) * 100) : null,
    },
    rows,
  };
}

export function resultsCsv(data: Awaited<ReturnType<typeof buildResults>>) {
  const head = ['participant', 'startedAt', 'chosenMaster', 'paymentMethod', 'price', 'secondsToOrder', 'mastersOpened', 'paymentSelections', 'catalogOrder', 'sessionId'];
  const esc = (v: unknown) => {
    const s = v == null ? '' : Array.isArray(v) ? v.join(' > ') : String(v);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = data.rows.map((r) =>
    [r.participant, r.startedAt, r.chosenMaster, r.paymentMethod, r.price, r.secondsToOrder, r.mastersOpened, r.paymentSelections, r.catalogOrder, r.sessionId].map(esc).join(','),
  );
  return [head.join(','), ...lines].join('\n');
}
