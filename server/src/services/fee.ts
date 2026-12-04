// Сервісний збір: 5% від ціни майстра, верхня межа 5 000 грн. Платить замовник.
export const FEE_RATE = 0.05;
export const FEE_CAP = 5000;

export function quote(price: number) {
  const serviceFee = Math.min(Math.round(price * FEE_RATE), FEE_CAP);
  return { price, serviceFee, total: price + serviceFee, rate: FEE_RATE, cap: FEE_CAP };
}
