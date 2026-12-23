import { randomUUID } from 'node:crypto';

import { createInMemoryTestDatabase } from '../../database/create-in-memory-test-database.js';
import { createRunRepository } from './run-repository.js';

describe('run repository', () => {
  it('fails clearly when the run to update is missing', async () => {
    const repository = createRunRepository(await createInMemoryTestDatabase());
    await expect(repository.updateRun(randomUUID(), { title: 'x' })).rejects.toThrow(
      'does not exist',
    );
  });

  it('counts nothing for no runs and finds no runs for unused media', async () => {
    const repository = createRunRepository(await createInMemoryTestDatabase());
    expect((await repository.countRegisteredRunnersByRunId([])).size).toBe(0);
    expect(await repository.findRunsUsingMediaAsset(randomUUID())).toEqual([]);
    expect(await repository.findRunBySlug('nothing')).toBeNull();
    expect(await repository.findNextPublishedRun('2026-12-17')).toBeNull();
  });
});
