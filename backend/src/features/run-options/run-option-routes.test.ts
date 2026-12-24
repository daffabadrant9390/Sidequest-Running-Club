import { randomUUID } from 'node:crypto';

import request from 'supertest';

import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';
import { buildDistanceLabel } from './run-option-service.js';

describe('run option routes', () => {
  let fixture: Awaited<ReturnType<typeof createTestApplicationFixture>>;
  let adminCookie: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
    adminCookie = fixture.buildSessionCookieHeader((await fixture.createUser('admin')).id);
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    adminCookie = fixture.buildSessionCookieHeader((await fixture.createUser('admin')).id);
  });

  const asAdmin = (method: 'get' | 'post' | 'put' | 'delete', path: string) =>
    request(fixture.application)[method](path).set('Cookie', adminCookie).set(CSRF_HEADERS);

  it('needs an admin', async () => {
    await request(fixture.application).get('/api/run-options/distances').expect(401);
    const memberCookie = fixture.buildSessionCookieHeader((await fixture.createUser('member')).id);
    await request(fixture.application)
      .get('/api/run-options/pace-groups')
      .set('Cookie', memberCookie)
      .expect(403);
  });

  it('builds labels from the amount and the unit', () => {
    expect(buildDistanceLabel(15, 'k')).toBe('15K');
    expect(buildDistanceLabel(2.5, 'k')).toBe('2.5K');
    expect(buildDistanceLabel(800, 'meter')).toBe('800m');
  });

  describe('distances', () => {
    it('adds, lists from short to long, edits and removes', async () => {
      const fifteen = await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 15, unit: 'k' })
        .expect(201);
      expect(fifteen.body.option).toMatchObject({ amount: 15, unit: 'k', label: '15K' });
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 800, unit: 'meter' })
        .expect(201);
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 2.5, unit: 'k' })
        .expect(201);

      const list = await asAdmin('get', '/api/run-options/distances').expect(200);
      expect((list.body.options as { label: string }[]).map((option) => option.label)).toEqual([
        '800m',
        '2.5K',
        '15K',
      ]);

      const path = `/api/run-options/distances/${fifteen.body.option.id as string}`;
      const edited = await asAdmin('put', path).send({ amount: 16, unit: 'k' }).expect(200);
      expect(edited.body.option.label).toBe('16K');
      await asAdmin('put', path).send({ amount: 16, unit: 'k' }).expect(200);
      await asAdmin('put', path).send({ amount: 2.5, unit: 'k' }).expect(409);

      await asAdmin('delete', path).expect(204);
      await asAdmin('delete', path).expect(404);
      await asAdmin('put', `/api/run-options/distances/${randomUUID()}`)
        .send({ amount: 1, unit: 'k' })
        .expect(404);
    });

    it('refuses a duplicate and a bad amount', async () => {
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 5, unit: 'k' })
        .expect(201);
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 5, unit: 'k' })
        .expect(409);
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 0, unit: 'k' })
        .expect(422);
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 1.234, unit: 'k' })
        .expect(422);
      await asAdmin('post', '/api/run-options/distances')
        .send({ amount: 5, unit: 'mile' })
        .expect(422);
      await asAdmin('delete', '/api/run-options/distances/not-an-id').expect(422);
    });
  });

  describe('pace groups', () => {
    it('adds, lists in the order added, edits and removes', async () => {
      const easy = await asAdmin('post', '/api/run-options/pace-groups')
        .send({ name: ' Easy ' })
        .expect(201);
      expect(easy.body.option.name).toBe('Easy');
      await asAdmin('post', '/api/run-options/pace-groups').send({ name: 'Fast' }).expect(201);
      const list = await asAdmin('get', '/api/run-options/pace-groups').expect(200);
      expect((list.body.options as { name: string }[]).map((option) => option.name)).toEqual([
        'Easy',
        'Fast',
      ]);

      const path = `/api/run-options/pace-groups/${easy.body.option.id as string}`;
      await asAdmin('put', path).send({ name: 'easy' }).expect(200);
      await asAdmin('put', path).send({ name: 'FAST' }).expect(409);
      await asAdmin('delete', path).expect(204);
      await asAdmin('delete', path).expect(404);
      await asAdmin('put', `/api/run-options/pace-groups/${randomUUID()}`)
        .send({ name: 'x' })
        .expect(404);
    });

    it('refuses a duplicate in any letter case and an empty name', async () => {
      await asAdmin('post', '/api/run-options/pace-groups').send({ name: 'Easy' }).expect(201);
      await asAdmin('post', '/api/run-options/pace-groups').send({ name: 'EASY' }).expect(409);
      await asAdmin('post', '/api/run-options/pace-groups').send({ name: '  ' }).expect(422);
    });
  });
});
