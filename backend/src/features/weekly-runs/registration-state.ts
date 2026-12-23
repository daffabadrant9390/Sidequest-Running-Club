import { getRunStartsAtEpochMs } from './run-time.js';

/**
 * - open: people can register
 * - started: the run's start time has passed ("Run has started")
 * - full: the capacity is reached (shows the "Full" badge)
 * - closed-by-admin: an admin closed registration by hand
 */
export type RegistrationState = 'open' | 'started' | 'full' | 'closed-by-admin';

export function getRegistrationState(input: {
  run: {
    runDate: string;
    kumpulTime: string;
    capacity: number | null;
    registrationOpen: boolean;
  };
  registeredCount: number;
  nowEpochMs: number;
}): RegistrationState {
  const { run, registeredCount, nowEpochMs } = input;

  if (nowEpochMs >= getRunStartsAtEpochMs(run.runDate, run.kumpulTime)) {
    return 'started';
  }
  if (run.capacity !== null && registeredCount >= run.capacity) {
    return 'full';
  }
  if (!run.registrationOpen) {
    return 'closed-by-admin';
  }
  return 'open';
}
