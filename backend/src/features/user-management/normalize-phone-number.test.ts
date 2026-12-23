import { normalizePhoneNumber } from './normalize-phone-number.js';

describe('normalizePhoneNumber', () => {
  it.each([
    ['+62 812-3456-789', '+628123456789'],
    ['+628123456789', '+628123456789'],
    ['+1 415 555 2671', '+14155552671'],
    ['+65 6123 4567', '+6561234567'],
  ])('turns %s into %s', (rawNumber, expectedNumber) => {
    expect(normalizePhoneNumber(rawNumber)).toBe(expectedNumber);
  });

  it.each(['08123456789', '8123456789', '+62', '+999 123', 'abc', ''])(
    'rejects %s',
    (rawNumber) => {
      expect(normalizePhoneNumber(rawNumber)).toBeNull();
    },
  );
});
