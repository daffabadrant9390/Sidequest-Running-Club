import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { createLegalPageRepository } from './legal-page-repository.js';

describe('legal page repository', () => {
  it('fails clearly when saving a page returns no row', async () => {
    const databaseReturningNothing = {
      insert: () => ({
        values: () => ({ onConflictDoUpdate: () => ({ returning: () => Promise.resolve([]) }) }),
      }),
    } as unknown as DatabaseConnection;
    await expect(
      createLegalPageRepository(databaseReturningNothing).savePage('privacy-policy', {
        title: 'Privacy Policy',
        description: null,
        published: false,
      }),
    ).rejects.toThrow('returned no row');
  });

  it('fails clearly when inserting a section returns no row', async () => {
    const databaseReturningNothing = {
      insert: () => ({ values: () => ({ returning: () => Promise.resolve([]) }) }),
    } as unknown as DatabaseConnection;
    await expect(
      createLegalPageRepository(databaseReturningNothing).insertSection({
        pageKind: 'privacy-policy',
        slug: 'a',
        title: 'A',
        bodyHtml: '<p>a</p>',
      }),
    ).rejects.toThrow('returned no row');
  });

  it('fails clearly when updating a missing section', async () => {
    const databaseReturningNothing = {
      update: () => ({ set: () => ({ where: () => ({ returning: () => Promise.resolve([]) }) }) }),
    } as unknown as DatabaseConnection;
    await expect(
      createLegalPageRepository(databaseReturningNothing).updateSection('missing', { title: 'x' }),
    ).rejects.toThrow('does not exist');
  });

  it('starts counting at minus one when a page has no sections', async () => {
    const databaseWithEmptyAggregate = {
      select: () => ({ from: () => ({ where: () => Promise.resolve([{ highest: null }]) }) }),
    } as unknown as DatabaseConnection;
    await expect(
      createLegalPageRepository(databaseWithEmptyAggregate).findHighestSortOrder('privacy-policy'),
    ).resolves.toBe(-1);
  });
});
