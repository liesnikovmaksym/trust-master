import { configureStore } from '@reduxjs/toolkit';
import { sessionReducer } from '@/features/session/sessionSlice';
import { orderReducer } from '@/features/order/orderSlice';
import { authReducer } from '@/features/auth/authSlice';

export const store = configureStore({
  reducer: { session: sessionReducer, order: orderReducer, auth: authReducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
