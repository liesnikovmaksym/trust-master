import type { OrderStatus, UpdateKind } from '@/shared/api/types';

type Tone = 'ok' | 'warn' | 'neutral' | 'navy';

export const statusInfo: Record<OrderStatus, { label: string; tone: Tone; icon: 'lock' | 'clock' | 'doc' | 'check' | 'phone' }> = {
  HELD: { label: 'Оплачено, чекає майстра', tone: 'ok', icon: 'lock' },
  IN_PROGRESS: { label: 'У роботі', tone: 'navy', icon: 'clock' },
  ACT_SUBMITTED: { label: 'Акт на підписі', tone: 'warn', icon: 'doc' },
  COMPLETED: { label: 'Завершено, виплачено', tone: 'ok', icon: 'check' },
  DIRECT: { label: 'Напряму з майстром', tone: 'neutral', icon: 'phone' },
};

export const updateTitle: Record<UpdateKind, string> = {
  CREATED: 'Замовлення створено',
  PAID: 'Оплату прийнято',
  DIRECT: 'Контакт майстра відкрито',
  READY: 'Майстер готовий приступити',
  STAGE: 'Етап робіт',
  ACT_SUBMITTED: 'Акт надіслано на підпис',
  ACT_RETURNED: 'Акт повернуто на доопрацювання',
  ACT_CONFIRMED: 'Акт підписано замовником',
  PAYOUT: 'Виплата майстру',
  REVIEW_WRITTEN: 'Відгук залишено',
  REVIEW_SHOWN: 'Відгук показано'
};

// Кроки безпечної угоди для смуги прогресу.
export const flow: { status: OrderStatus; label: string }[] = [
  { status: 'HELD', label: 'Оплачено' },
  { status: 'IN_PROGRESS', label: 'Роботи' },
  { status: 'ACT_SUBMITTED', label: 'Акт' },
  { status: 'COMPLETED', label: 'Виплата' },
];
