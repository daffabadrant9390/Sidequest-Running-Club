import { submitRegistrationRequestSchema } from './registration-schemas.js';

describe('submitRegistrationRequestSchema', () => {
  const validBody = {
    fullName: ' Dina ',
    email: ' Dina@Example.test ',
    whatsappNumber: '08123456789',
    isFirstTime: true,
  };

  it('trims the name and normalizes the number', () => {
    const parsed = submitRegistrationRequestSchema.parse(validBody);
    expect(parsed.fullName).toBe('Dina');
    expect(parsed.whatsappNumber).toBe('+628123456789');
    expect(parsed.email).toBe('dina@example.test');
  });

  it('needs a valid email and accepts a number from another country', () => {
    expect(submitRegistrationRequestSchema.safeParse({ ...validBody, email: 'dina' }).success).toBe(
      false,
    );
    const withoutEmail: Record<string, unknown> = { ...validBody };
    delete withoutEmail['email'];
    expect(submitRegistrationRequestSchema.safeParse(withoutEmail).success).toBe(false);
    expect(
      submitRegistrationRequestSchema.parse({ ...validBody, whatsappNumber: '+65 9123 4567' })
        .whatsappNumber,
    ).toBe('+6591234567');
  });

  it('removes a leading @ from the Instagram handle', () => {
    const parsed = submitRegistrationRequestSchema.parse({
      ...validBody,
      instagramHandle: '@dina',
    });
    expect(parsed.instagramHandle).toBe('dina');
  });

  it('rejects a bad number and a bad handle', () => {
    expect(
      submitRegistrationRequestSchema.safeParse({ ...validBody, whatsappNumber: '123' }).success,
    ).toBe(false);
    expect(
      submitRegistrationRequestSchema.safeParse({ ...validBody, instagramHandle: 'a b' }).success,
    ).toBe(false);
  });
});
