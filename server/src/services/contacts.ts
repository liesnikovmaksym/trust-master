// Приховує в повідомленні чату контакти, через які угоду можна вивести з платформи:
// телефони, пошту, посилання, телеграм- та інші @-нікнейми.
const HIDDEN = '[контакт приховано]';

const patterns: RegExp[] = [
  /[\w.+-]+@[\w-]+\.[\w.-]+/g, // пошта
  /\b(?:https?:\/\/|www\.)\S+/gi, // посилання
  /\b(?:t\.me|wa\.me|viber\.click|instagram\.com|facebook\.com|fb\.me)\/\S*/gi,
  /\b[\w-]+\.(?:com|ua|net|org|me|io|info|biz|online|site)\b\S*/gi, // домени без http
  /(?:^|(?<=\s))@[A-Za-z0-9_]{4,}/g, // нікнейми
  // українські номери: 0XX XXX XX XX, +380..., з пробілами, дефісами, дужками; дати й час не чіпаємо
  /(?<!\d)(?:\+?\s*3[\s\-()]*8[\s\-()]*)?\(?0(?:[\s\-()]*\d){9}(?!\d)/g,
];

export function maskContacts(text: string): { text: string; masked: boolean } {
  let out = text;
  for (const re of patterns) out = out.replace(re, HIDDEN);
  return { text: out, masked: out !== text };
}

// Пропозиція перенести розмову в месенджер чи соцмережу. Текст не змінюємо, але це порушення правил чату.
const OFFSITE =
  /(?<!\p{L})(вайбер\p{L}*|viber|телеграм\p{L}*|телеґрам\p{L}*|telegram|тг|tg|ватсап\p{L}*|вотсап\p{L}*|whatsapp|інстаграм\p{L}*|инстаграм\p{L}*|інста|інсту|інсті|інстою|instagram|insta|фейсбук\p{L}*|facebook|сигнал|сигналі|сигналом|signal|messenger|месенджер\p{L}*|мессенджер\p{L}*|директ|директі|direct)(?!\p{L})/iu;

export const detectOffsite = (text: string) => OFFSITE.test(text);

export const STRIKES_LIMIT = 3;
export const BLOCK_HOURS = 24;
