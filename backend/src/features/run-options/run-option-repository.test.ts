import { randomUUID } from 'node:crypto';

import { createInMemoryTestDatabase } from '../../database/create-in-memory-test-database.js';
import { createRunOptionRepository } from './run-option-repository.js';

describe('run option repository', () => {
  it('fails clearly when the option to update is missing', async () => {
    const repository = createRunOptionRepository(await createInMemoryTestDatabase());
    await expect(
      repository.updateDistanceOption(randomUUID(), { amount: '5', unit: 'k', label: '5K' }),
    ).rejects.toThrow('does not exist');
    await expect(repository.updatePaceOption(randomUUID(), 'Easy')).rejects.toThrow(
      'does not exist',
    );
  });

  it('finds options by id, label and name', async () => {
    const repository = createRunOptionRepository(await createInMemoryTestDatabase());
    const distance = await repository.insertDistanceOption({ amount: '5', unit: 'k', label: '5K' });
    const pace = await repository.insertPaceOption('Easy');

    expect((await repository.findDistanceOption(distance.id))?.label).toBe('5K');
    expect(await repository.findDistanceOption(randomUUID())).toBeNull();
    expect((await repository.findDistanceOptionByLabel('5K'))?.id).toBe(distance.id);
    expect(await repository.findDistanceOptionByLabel('6K')).toBeNull();
    expect((await repository.findPaceOption(pace.id))?.name).toBe('Easy');
    expect(await repository.findPaceOption(randomUUID())).toBeNull();
    expect((await repository.findPaceOptionByName('EASY'))?.id).toBe(pace.id);
    expect(await repository.findPaceOptionByName('Fast')).toBeNull();
  });
});
