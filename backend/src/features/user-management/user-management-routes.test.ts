import { randomUUID } from 'node:crypto';

import request from 'supertest';

import {
  CSRF_HEADERS,
  TEST_PASSWORD,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

function listEmails(responseBody: { users: { email: string }[] }): string[] {
  return responseBody.users.map((user) => user.email);
}

describe('user management API', () => {
  let fixture: Fixture;
  let adminId: string;
  let adminCookie: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    const adminUser = await fixture.createUser('admin');
    adminId = adminUser.id;
    adminCookie = fixture.buildSessionCookieHeader(adminUser.id);
  });

  const asAdmin = {
    get: (path: string) => request(fixture.application).get(path).set('Cookie', adminCookie),
    post: (path: string) =>
      request(fixture.application).post(path).set(CSRF_HEADERS).set('Cookie', adminCookie),
    patch: (path: string) =>
      request(fixture.application).patch(path).set(CSRF_HEADERS).set('Cookie', adminCookie),
    delete: (path: string) =>
      request(fixture.application).delete(path).set(CSRF_HEADERS).set('Cookie', adminCookie),
  };

  const newPersonBody = {
    displayName: 'Dina Putri',
    email: ' Dina@Example.test ',
    phoneNumber: '+62 812-3456-789',
    role: 'member',
    temporaryPassword: 'temporary-password-1',
  };

  describe('access', () => {
    it('needs a sign-in', async () => {
      expect((await request(fixture.application).get('/api/users')).status).toBe(401);
    });

    it('keeps members out', async () => {
      const member = await fixture.createUser('member');
      const response = await request(fixture.application)
        .get('/api/users')
        .set('Cookie', fixture.buildSessionCookieHeader(member.id));
      expect(response.status).toBe(403);
    });

    it('keeps admins out until they replace a temporary password', async () => {
      const pendingAdmin = await fixture.createUser('admin', { mustChangePassword: true });
      const response = await request(fixture.application)
        .get('/api/users')
        .set('Cookie', fixture.buildSessionCookieHeader(pendingAdmin.id));
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');
    });
  });

  describe('adding a person', () => {
    it('creates the person with a normalized email and phone, and no password in the answer', async () => {
      const response = await asAdmin.post('/api/users').send(newPersonBody);

      expect(response.status).toBe(201);
      expect(response.body.user).toMatchObject({
        displayName: 'Dina Putri',
        email: 'dina@example.test',
        phoneNumber: '+628123456789',
        role: 'member',
        mustChangePassword: true,
      });
      expect(JSON.stringify(response.body)).not.toContain('temporary-password-1');
      expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    });

    it('lets a new admin sign in, but only to change the temporary password', async () => {
      await asAdmin.post('/api/users').send({ ...newPersonBody, role: 'admin' });

      const logIn = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: 'dina@example.test', password: 'temporary-password-1' });
      expect(logIn.status).toBe(200);
      expect(logIn.body.user.mustChangePassword).toBe(true);

      const cookie = (logIn.headers['set-cookie'] as unknown as string[])[0]?.split(';')[0] ?? '';
      const blocked = await request(fixture.application).get('/api/runs').set('Cookie', cookie);
      expect(blocked.status).toBe(403);

      const changed = await request(fixture.application)
        .post('/api/authentication/change-password')
        .set(CSRF_HEADERS)
        .set('Cookie', cookie)
        .send({ currentPassword: 'temporary-password-1', newPassword: 'a-brand-new-password' });
      expect(changed.status).toBe(200);
      expect(changed.body.user.mustChangePassword).toBe(false);

      const allowed = await request(fixture.application).get('/api/runs').set('Cookie', cookie);
      expect(allowed.status).toBe(200);
    });

    it('works without a phone number', async () => {
      const response = await asAdmin
        .post('/api/users')
        .send({ ...newPersonBody, phoneNumber: null });
      expect(response.status).toBe(201);
      expect(response.body.user.phoneNumber).toBeNull();
    });

    it('refuses a used email, a short password, a bad phone and a bad role', async () => {
      await asAdmin.post('/api/users').send(newPersonBody);

      const sameEmail = await asAdmin.post('/api/users').send(newPersonBody);
      expect(sameEmail.status).toBe(409);
      expect(sameEmail.body.error.code).toBe('EMAIL_ALREADY_USED');

      const other = { ...newPersonBody, email: 'other@example.test' };
      expect(
        (await asAdmin.post('/api/users').send({ ...other, temporaryPassword: 'short' })).status,
      ).toBe(422);
      expect(
        (await asAdmin.post('/api/users').send({ ...other, phoneNumber: '08123456789' })).status,
      ).toBe(422);
      expect((await asAdmin.post('/api/users').send({ ...other, role: 'owner' })).status).toBe(422);
    });
  });

  describe('listing', () => {
    it('lists, searches and filters people', async () => {
      await asAdmin.post('/api/users').send(newPersonBody);
      await asAdmin
        .post('/api/users')
        .send({ ...newPersonBody, displayName: 'Budi', email: 'budi@example.test', role: 'admin' });

      const all = await asAdmin.get('/api/users');
      expect(all.body.totalCount).toBe(3);

      const search = await asAdmin.get('/api/users?search=budi');
      expect(listEmails(search.body as Parameters<typeof listEmails>[0])).toEqual([
        'budi@example.test',
      ]);

      const members = await asAdmin.get('/api/users?role=member');
      expect(members.body.totalCount).toBe(1);

      expect((await asAdmin.get('/api/users?search=100%25')).body.totalCount).toBe(0);
    });
  });

  describe('changing a person', () => {
    it('updates name, phone, email and role, and can clear the phone', async () => {
      const created = await asAdmin.post('/api/users').send(newPersonBody);
      const personId = created.body.user.id as string;

      const updated = await asAdmin.patch(`/api/users/${personId}`).send({
        displayName: 'Dina P.',
        email: 'dina.p@example.test',
        role: 'admin',
        phoneNumber: null,
      });
      expect(updated.status).toBe(200);
      expect(updated.body.user).toMatchObject({
        displayName: 'Dina P.',
        email: 'dina.p@example.test',
        role: 'admin',
        phoneNumber: null,
      });
    });

    it('keeps the email check from blocking the same person', async () => {
      const created = await asAdmin.post('/api/users').send(newPersonBody);
      const personId = created.body.user.id as string;

      const sameEmail = await asAdmin
        .patch(`/api/users/${personId}`)
        .send({ email: 'dina@example.test' });
      expect(sameEmail.status).toBe(200);

      const takenEmail = await asAdmin.patch(`/api/users/${personId}`).send({
        email: (await fixture.userRepository.findUserById(adminId))?.email,
      });
      expect(takenEmail.status).toBe(409);
    });

    it('blocks demoting yourself, but lets an admin demote another admin', async () => {
      const demoteSelf = await asAdmin.patch(`/api/users/${adminId}`).send({ role: 'member' });
      expect(demoteSelf.status).toBe(403);

      const otherAdmin = await fixture.createUser('admin');
      const demoteOther = await asAdmin
        .patch(`/api/users/${otherAdmin.id}`)
        .send({ role: 'member' });
      expect(demoteOther.status).toBe(200);
      expect(await fixture.userRepository.countAdmins()).toBe(1);
    });

    it('keeps the role when it is sent unchanged', async () => {
      const response = await asAdmin
        .patch(`/api/users/${adminId}`)
        .send({ role: 'admin', displayName: 'Boss' });
      expect(response.status).toBe(200);
    });

    it('answers 404 for a person who does not exist', async () => {
      const response = await asAdmin.patch(`/api/users/${randomUUID()}`).send({ displayName: 'x' });
      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('USER_NOT_FOUND');
      expect((await asAdmin.delete(`/api/users/${randomUUID()}`)).status).toBe(404);
      expect(
        (
          await asAdmin
            .post(`/api/users/${randomUUID()}/reset-password`)
            .send({ temporaryPassword: 'x'.repeat(12) })
        ).status,
      ).toBe(404);
    });
  });

  describe('resetting a password', () => {
    it('sets a new temporary password that must be replaced', async () => {
      const member = await fixture.createUser('member');
      const reset = await asAdmin
        .post(`/api/users/${member.id}/reset-password`)
        .send({ temporaryPassword: 'another-temporary-1' });
      expect(reset.status).toBe(200);
      expect(reset.body.user.mustChangePassword).toBe(true);

      const oldPassword = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: member.email, password: TEST_PASSWORD });
      expect(oldPassword.status).toBe(401);

      const newPassword = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: member.email, password: 'another-temporary-1' });
      expect(newPassword.status).toBe(200);
    });
  });

  describe('removing a person', () => {
    it('removes a member', async () => {
      const member = await fixture.createUser('member');
      expect((await asAdmin.delete(`/api/users/${member.id}`)).status).toBe(204);
      expect(await fixture.userRepository.findUserById(member.id)).toBeNull();
    });

    it('blocks removing yourself', async () => {
      const response = await asAdmin.delete(`/api/users/${adminId}`);
      expect(response.status).toBe(403);
    });

    it('keeps a removed person out right away', async () => {
      const member = await fixture.createUser('admin');
      const memberCookie = fixture.buildSessionCookieHeader(member.id);
      await asAdmin.delete(`/api/users/${member.id}`);
      const response = await request(fixture.application)
        .get('/api/runs')
        .set('Cookie', memberCookie);
      expect(response.status).toBe(401);
    });
  });

  describe('changing your own password', () => {
    it('refuses a wrong current password and an unchanged password', async () => {
      const wrong = await asAdmin
        .post('/api/authentication/change-password')
        .send({ currentPassword: 'nope-nope-nope', newPassword: 'a-brand-new-password' });
      expect(wrong.status).toBe(422);
      expect(wrong.body.error.code).toBe('CURRENT_PASSWORD_WRONG');

      const same = await asAdmin
        .post('/api/authentication/change-password')
        .send({ currentPassword: TEST_PASSWORD, newPassword: TEST_PASSWORD });
      expect(same.status).toBe(422);
      expect(same.body.error.code).toBe('NEW_PASSWORD_UNCHANGED');

      const short = await asAdmin
        .post('/api/authentication/change-password')
        .send({ currentPassword: TEST_PASSWORD, newPassword: 'short' });
      expect(short.status).toBe(422);
    });

    it('needs a sign-in', async () => {
      const response = await request(fixture.application)
        .post('/api/authentication/change-password')
        .set(CSRF_HEADERS)
        .send({ currentPassword: 'a', newPassword: 'b'.repeat(12) });
      expect(response.status).toBe(401);
    });
  });
});
