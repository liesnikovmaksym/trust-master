import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { http } from '@/shared/api/http';
import type { Session } from '@/shared/api/types';

const KEY = 'tm-session';

// Код учасника береться з посилання ?p=P1. Новий код або ?reset=1 починає нову сесію.
export const startSession = createAsyncThunk('session/start', async () => {
  const url = new URL(window.location.href);
  const participant = url.searchParams.get('p')?.trim().slice(0, 12) || null;
  const reset = url.searchParams.has('reset');
  if (participant || reset) {
    url.searchParams.delete('p');
    url.searchParams.delete('reset');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  const saved = localStorage.getItem(KEY);
  if (saved && !reset) {
    const s = JSON.parse(saved) as Session;
    if (!participant || participant === s.participant) {
      try {
        return await http<Session>(`/sessions/${s.id}`);
      } catch {
        /* сесію видалено, створимо нову */
      }
    }
  }
  const s = await http<Session>('/sessions', {
    method: 'POST',
    body: JSON.stringify(participant ? { participant } : {}),
  });
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
});

interface State {
  id: string | null;
  participant: string | null;
  seed: number;
  status: 'idle' | 'loading' | 'ready' | 'error';
}

const initialState: State = { id: null, participant: null, seed: 1, status: 'idle' };

const slice = createSlice({
  name: 'session',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(startSession.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(startSession.fulfilled, (s, a) => {
        s.id = a.payload.id;
        s.participant = a.payload.participant;
        s.seed = a.payload.seed;
        s.status = 'ready';
      })
      .addCase(startSession.rejected, (s) => {
        s.status = 'error';
      });
  },
});

export const sessionReducer = slice.reducer;
