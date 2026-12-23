import request from 'supertest';

import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

describe('overview API', () => {
  let fixture: Fixture;
  let adminCookie: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    adminCookie = fixture.buildSessionCookieHeader((await fixture.createUser('admin')).id);
  });

  const getOverview = () =>
    request(fixture.application).get('/api/overview').set('Cookie', adminCookie);

  it('warns when there is no published run and nothing is going on', async () => {
    const response = await getOverview();

    expect(response.status).toBe(200);
    expect(response.body.overview).toEqual({
      nextRun: null,
      hasPublishedUpcomingRun: false,
      newMessageCount: 0,
      firstTimerCount: 0,
      latestSignUps: [],
      activeHeroSlideCount: 0,
    });
  });

  it('shows the next draft run, new messages and its sign-ups', async () => {
    const createdRun = await request(fixture.application)
      .post('/api/runs')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({
        title: 'Sunday run',
        runDate: '2026-12-20',
        kumpulTime: '06:00',
        meetingPointName: 'GBK',
      });
    await fixture.contactMessageService.submitMessage({
      name: 'Rani',
      contact: 'rani@example.test',
      topic: 'other',
      message: 'Hello there',
    });

    const response = await getOverview();

    expect(response.body.overview.nextRun.id).toBe(createdRun.body.run.id);
    expect(response.body.overview.hasPublishedUpcomingRun).toBe(false);
    expect(response.body.overview.newMessageCount).toBe(1);
  });

  it('is closed to signed-out people', async () => {
    expect((await request(fixture.application).get('/api/overview')).status).toBe(401);
  });
});
