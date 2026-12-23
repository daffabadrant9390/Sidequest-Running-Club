import { normalizeWhatsappNumber } from './normalize-whatsapp-number.js';

describe('normalizeWhatsappNumber', () => {
  it.each([
    ['08123456789', '+628123456789'],
    ['+628123456789', '+628123456789'],
    ['628123456789', '+628123456789'],
    ['0812-3456-789', '+628123456789'],
    ['+62 (812) 3456 789', '+628123456789'],
  ])('turns %s into %s', (rawNumber, expectedNumber) => {
    expect(normalizeWhatsappNumber(rawNumber)).toBe(expectedNumber);
  });

  it.each(['abc', '0212345678', '+14155550123', '08123', '', '081234567890123456'])(
    'rejects %s',
    (rawNumber) => {
      expect(normalizeWhatsappNumber(rawNumber)).toBeNull();
    },
  );
});
