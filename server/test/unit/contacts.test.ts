import { describe, expect, it } from 'vitest';
import { detectOffsite, maskContacts } from '../../src/services/contacts.js';

const HIDDEN = '[контакт приховано]';

describe('maskContacts', () => {
  it.each([
    ['пишіть 067 123 45 67', 'пишіть ' + HIDDEN],
    ['мій +38 (050) 123-45-67', 'мій ' + HIDDEN],
    ['0671234567', HIDDEN],
    ['пошта ivan.pro@gmail.com', 'пошта ' + HIDDEN],
    ['дивіться https://example.com/work', 'дивіться ' + HIDDEN],
    ['канал t.me/master_ivan', 'канал ' + HIDDEN],
    ['сайт ivanremont.com.ua', 'сайт ' + HIDDEN],
    ['мій нік @ivan_master', 'мій нік ' + HIDDEN],
  ])('приховує контакт: %s', (input, expected) => {
    expect(maskContacts(input)).toEqual({ text: expected, masked: true });
  });

  it.each([
    'Можу прийти 15.12.2026 о 9:30',
    'Площа 12 м2, ціна 4500 грн',
    'Плитка 60х120, клей Ceresit CM 17',
    'Добрий день! Коли вам зручно?',
  ])('не чіпає звичайний текст: %s', (input) => {
    expect(maskContacts(input)).toEqual({ text: input, masked: false });
  });
});

describe('detectOffsite', () => {
  it.each(['Напишіть мені у вайбер', 'Давайте в телеграмі', 'скиньте в тг', 'Є whatsapp?', 'пишіть в інсту', 'Viber є?'])(
    'бачить пропозицію месенджера: %s',
    (text) => expect(detectOffsite(text)).toBe(true),
  );

  it.each(['Потрібна сигналізація', 'Інсталяція бойлера', 'Обговоримо в особистому кабінеті', 'Плитка в коридорі'])(
    'не реагує на схожі слова: %s',
    (text) => expect(detectOffsite(text)).toBe(false),
  );
});
