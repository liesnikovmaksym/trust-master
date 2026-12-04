import { useCallback } from 'react';
import { useAppSelector } from '@/app/hooks';

// Журнал дій учасника для протоколу тестування. Помилки мовчки ігноруються.
export function useTrack() {
  const sessionId = useAppSelector((s) => s.session.id);
  return useCallback(
    (type: string, payload?: Record<string, unknown>) => {
      if (!sessionId) return;
      const body = JSON.stringify({ sessionId, type, path: window.location.pathname + window.location.search, payload });
      fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(
        () => undefined,
      );
    },
    [sessionId],
  );
}
