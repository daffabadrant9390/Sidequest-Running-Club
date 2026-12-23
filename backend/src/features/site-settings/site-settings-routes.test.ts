import request from 'supertest';

import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

describe('site settings API', () => {
  let fixture: Fixture;
  let adminCookie: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    adminCookie = fixture.buildSessionCookieHeader((await fixture.createUser('admin')).id);
  });

  it('starts with every setting empty and shows them to visitors', async () => {
    const adminResponse = await request(fixture.application)
      .get('/api/settings')
      .set('Cookie', adminCookie);
    const publicResponse = await request(fixture.application).get('/api/public/settings');

    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body.settings.contactEmail).toBeNull();
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.settings).toEqual(adminResponse.body.settings);
  });

  it('saves, changes and clears settings', async () => {
    const saveResponse = await request(fixture.application)
      .patch('/api/settings')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({
        contactEmail: 'hello@sidequest.test',
        whatsappNumber: '08123456789',
        instagramHandle: '@sidequestrunners',
        footerLine: 'No pace. No pressure. Just run.',
      });

    expect(saveResponse.status).toBe(200);
    expect(saveResponse.body.settings).toMatchObject({
      contactEmail: 'hello@sidequest.test',
      whatsappNumber: '+628123456789',
      instagramHandle: 'sidequestrunners',
    });

    const clearResponse = await request(fixture.application)
      .patch('/api/settings')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ contactEmail: null, footerLine: 'New line' });

    expect(clearResponse.body.settings.contactEmail).toBeNull();
    expect(clearResponse.body.settings.footerLine).toBe('New line');
    expect(clearResponse.body.settings.instagramHandle).toBe('sidequestrunners');
  });

  it('rejects wrong values', async () => {
    const response = await request(fixture.application)
      .patch('/api/settings')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ contactEmail: 'not-an-email', whatsappChannelUrl: 'javascript:alert(1)' });
    const badNumber = await request(fixture.application)
      .patch('/api/settings')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ whatsappNumber: '12345' });
    const badHandle = await request(fixture.application)
      .patch('/api/settings')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ threadsHandle: 'no spaces allowed' });

    expect(response.status).toBe(422);
    expect(badNumber.status).toBe(422);
    expect(badHandle.status).toBe(422);
  });

  it('is closed to members and signed-out people', async () => {
    const memberCookie = fixture.buildSessionCookieHeader((await fixture.createUser('member')).id);

    expect((await request(fixture.application).get('/api/settings')).status).toBe(401);
    expect(
      (await request(fixture.application).get('/api/settings').set('Cookie', memberCookie)).status,
    ).toBe(403);
  });
});
