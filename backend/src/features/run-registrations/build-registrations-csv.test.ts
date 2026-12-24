import type { RegistrationRow } from '../../database/schema.js';
import { buildRegistrationsCsv } from './build-registrations-csv.js';

function buildRegistration(overrides: Partial<RegistrationRow>): RegistrationRow {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    runId: '00000000-0000-4000-8000-000000000002',
    fullName: 'Dina',
    email: 'dina@example.test',
    whatsappNumber: '+628123456789',
    instagramHandle: 'dina.runs',
    distance: '5K',
    paceGroup: 'Easy',
    isFirstTime: true,
    note: null,
    status: 'registered',
    createdAt: new Date(Date.UTC(2026, 11, 19, 20, 5, 0)),
    ...overrides,
  };
}

describe('buildRegistrationsCsv', () => {
  it('starts with a byte order mark and a header row', () => {
    const csvText = buildRegistrationsCsv([]);
    expect(csvText.startsWith('\uFEFF"Name","Email","WhatsApp"')).toBe(true);
  });

  it('writes one row per runner with Jakarta time', () => {
    const csvText = buildRegistrationsCsv([buildRegistration({})]);
    expect(csvText).toContain(
      '"Dina","dina@example.test","+628123456789","dina.runs","5K","Easy","Yes","","2026-12-20 03:05"',
    );
  });

  it('doubles quotes inside a cell', () => {
    const csvText = buildRegistrationsCsv([buildRegistration({ note: 'say "hi"' })]);
    expect(csvText).toContain('"say ""hi"""');
  });

  it('keeps formula-looking text from running in a spreadsheet', () => {
    const csvText = buildRegistrationsCsv([buildRegistration({ fullName: '=HYPERLINK("x")' })]);
    expect(csvText).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('writes No for returning runners and empty cells for missing values', () => {
    const csvText = buildRegistrationsCsv([
      buildRegistration({
        isFirstTime: false,
        instagramHandle: null,
        distance: null,
        paceGroup: null,
      }),
    ]);
    expect(csvText).toContain('"+628123456789","","","","No"');
  });
});
