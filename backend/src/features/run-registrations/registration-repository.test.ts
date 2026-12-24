import { randomUUID } from 'node:crypto';

import { createInMemoryTestDatabase } from '../../database/create-in-memory-test-database.js';
import { runs } from '../../database/schema.js';
import { createRegistrationRepository } from './registration-repository.js';

const details = {
  fullName: 'Dina',
  email: 'dina@example.test',
  whatsappNumber: '+628123456789',
  instagramHandle: null,
  distance: null,
  paceGroup: null,
  isFirstTime: false,
  note: null,
};

async function setUp() {
  const database = await createInMemoryTestDatabase();
  const [run] = await database
    .insert(runs)
    .values({
      slug: 'test-run',
      title: 'Test run',
      runDate: '2026-12-20',
      kumpulTime: '06:00',
      meetingPointName: 'Monas',
      status: 'published',
    })
    .returning();
  if (!run) {
    throw new Error('Run was not created.');
  }
  return { repository: createRegistrationRepository(database), runId: run.id };
}

describe('registration repository', () => {
  it('passes a missing run to the decision and lets it reject', async () => {
    const { repository } = await setUp();
    const decide = jest.fn(() => {
      throw new Error('no run');
    });

    await expect(
      repository.registerRunner({
        runId: randomUUID(),
        whatsappNumber: details.whatsappNumber,
        email: details.email,
        decide,
      }),
    ).rejects.toThrow('no run');
    expect(decide).toHaveBeenCalledWith({
      run: null,
      registeredCount: 0,
      existingRegistration: null,
    });
  });

  it('refuses to keep or reactivate a registration that does not exist', async () => {
    const { repository, runId } = await setUp();

    await expect(
      repository.registerRunner({
        runId,
        whatsappNumber: details.whatsappNumber,
        email: details.email,
        decide: () => ({ action: 'keep-existing' }),
      }),
    ).rejects.toThrow('does not exist');
    await expect(
      repository.registerRunner({
        runId,
        whatsappNumber: details.whatsappNumber,
        email: details.email,
        decide: () => ({ action: 'reactivate', details }),
      }),
    ).rejects.toThrow('does not exist');
  });

  it('fails clearly when the registration to update is missing', async () => {
    const { repository } = await setUp();
    await expect(repository.updateRegistrationStatus(randomUUID(), 'cancelled')).rejects.toThrow(
      'does not exist',
    );
  });

  it('finds no registration for another run', async () => {
    const { repository, runId } = await setUp();
    const { registration } = await repository.registerRunner({
      runId,
      whatsappNumber: details.whatsappNumber,
      email: details.email,
      decide: () => ({ action: 'create', details }),
    });
    expect(await repository.findRegistration(randomUUID(), registration.id)).toBeNull();
    expect(await repository.findRegistration(runId, registration.id)).not.toBeNull();
  });
});

describe('registration repository, finding an earlier registration', () => {
  it('finds it by email when the number is new, and by number when the email is new', async () => {
    const { repository, runId } = await setUp();
    await repository.registerRunner({
      runId,
      whatsappNumber: details.whatsappNumber,
      email: details.email,
      decide: () => ({ action: 'create', details }),
    });

    const decide = jest.fn(() => ({ action: 'keep-existing' as const }));
    await repository.registerRunner({
      runId,
      whatsappNumber: '+628111111111',
      email: details.email,
      decide,
    });
    await repository.registerRunner({
      runId,
      whatsappNumber: details.whatsappNumber,
      email: 'other@example.test',
      decide,
    });
    expect(decide).toHaveBeenCalledTimes(2);
    for (const [context] of decide.mock.calls as unknown as [
      { existingRegistration: { email: string } | null },
    ][]) {
      expect(context.existingRegistration?.email).toBe(details.email);
    }
  });
});
