import { getRegistrationState } from './registration-state.js';

const run = {
  runDate: '2026-12-20',
  kumpulTime: '06:00',
  capacity: 10 as number | null,
  registrationOpen: true,
};
const beforeStart = Date.UTC(2026, 11, 19, 22, 59, 0);
const atStart = Date.UTC(2026, 11, 19, 23, 0, 0);

describe('getRegistrationState', () => {
  it('is open while there is room and the run has not started', () => {
    expect(getRegistrationState({ run, registeredCount: 9, nowEpochMs: beforeStart })).toBe('open');
  });

  it('is open without a capacity', () => {
    expect(
      getRegistrationState({
        run: { ...run, capacity: null },
        registeredCount: 500,
        nowEpochMs: beforeStart,
      }),
    ).toBe('open');
  });

  it('is full when the capacity is reached', () => {
    expect(getRegistrationState({ run, registeredCount: 10, nowEpochMs: beforeStart })).toBe(
      'full',
    );
  });

  it('is closed by admin when switched off', () => {
    expect(
      getRegistrationState({
        run: { ...run, registrationOpen: false },
        registeredCount: 0,
        nowEpochMs: beforeStart,
      }),
    ).toBe('closed-by-admin');
  });

  it('is started from the start time on, even when full or closed', () => {
    expect(
      getRegistrationState({
        run: { ...run, registrationOpen: false },
        registeredCount: 10,
        nowEpochMs: atStart,
      }),
    ).toBe('started');
  });
});
