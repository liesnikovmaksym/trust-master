import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { AUTH_KEY, http } from '@/shared/api/http';
import type { AuthUser } from '@/shared/api/types';

interface AuthResponse { token: string; user: AuthUser }

const save = (r: AuthResponse) => {
  localStorage.setItem(AUTH_KEY, r.token);
  return r.user;
};

export const loadMe = createAsyncThunk('auth/me', async () => {
  if (!localStorage.getItem(AUTH_KEY)) return null;
  try {
    return await http<AuthUser>('/auth/me');
  } catch {
    localStorage.removeItem(AUTH_KEY);
    return null;
  }
});

export const login = createAsyncThunk('auth/login', async (body: { email: string; password: string }) =>
  save(await http<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) })),
);

export const register = createAsyncThunk('auth/register', async (body: { name: string; email: string; password: string }) =>
  save(await http<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) })),
);

interface State {
  user: AuthUser | null;
  ready: boolean;
}

const slice = createSlice({
  name: 'auth',
  initialState: { user: null, ready: false } as State,
  reducers: {
    logout(s) {
      localStorage.removeItem(AUTH_KEY);
      s.user = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(loadMe.fulfilled, (s, a) => {
      s.user = a.payload;
      s.ready = true;
    })
      .addCase(loadMe.rejected, (s) => {
        s.ready = true;
      })
      .addCase(login.fulfilled, (s, a) => {
        s.user = a.payload;
      })
      .addCase(register.fulfilled, (s, a) => {
        s.user = a.payload;
      });
  },
});

export const { logout } = slice.actions;
export const authReducer = slice.reducer;
