const nf = new Intl.NumberFormat('uk-UA');

export const uah = (n: number) => `${nf.format(n)}\u00a0грн`;
export const num = (n: number) => nf.format(n);
export const rating = (n: number) => n.toFixed(1).replace('.', ',');

/** Українська множина: plural(5, ['угода', 'угоди', 'угод']) */
export function plural(n: number, forms: [string, string, string]) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

const months = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
export function date(d: string | Date) {
  const x = new Date(d);
  return `${x.getDate()} ${months[x.getMonth()]} ${x.getFullYear()}`;
}

export function since(d: string | Date) {
  const days = Math.max(0, Math.round((Date.now() - +new Date(d)) / 86_400_000));
  if (days < 31) return `${days} ${plural(days, ['день', 'дні', 'днів'])}`;
  const m = Math.round(days / 30);
  if (m < 12) return `${m} ${plural(m, ['місяць', 'місяці', 'місяців'])}`;
  const y = Math.floor(m / 12);
  return `${y} ${plural(y, ['рік', 'роки', 'років'])}`;
}

export function dateTime(d: string | Date) {
  return new Date(d).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}
