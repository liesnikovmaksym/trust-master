import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PaymentMethod } from '@/shared/api/types';

export interface OrderDraft {
  masterSlug: string | null;
  description: string;
  area: string;
  price: string;
  preferredDate: string;
  paymentMethod: PaymentMethod | null;
  step: 1 | 2;
}

const initialState: OrderDraft = {
  masterSlug: null,
  description: '',
  area: '',
  price: '',
  preferredDate: '',
  paymentMethod: null,
  step: 1,
};

const slice = createSlice({
  name: 'order',
  initialState,
  reducers: {
    startDraft(state, a: PayloadAction<string>) {
      if (state.masterSlug !== a.payload) return { ...initialState, masterSlug: a.payload };
      return state;
    },
    updateDraft(state, a: PayloadAction<Partial<Omit<OrderDraft, 'masterSlug'>>>) {
      Object.assign(state, a.payload);
    },
    resetDraft: () => initialState,
  },
});

export const { startDraft, updateDraft, resetDraft } = slice.actions;
export const orderReducer = slice.reducer;
