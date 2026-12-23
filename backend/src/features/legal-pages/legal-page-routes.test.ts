import { randomUUID } from 'node:crypto';

import request from 'supertest';

import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

describe('legal pages API', () => {
  let fixture: Fixture;
  let adminCookie: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    adminCookie = fixture.buildSessionCookieHeader((await fixture.createUser('admin')).id);
  });

  const asAdmin = (method: 'get' | 'put' | 'post' | 'patch' | 'delete', path: string) => {
    const agent = request(fixture.application);
    const pendingRequest = {
      get: agent.get(path),
      put: agent.put(path),
      post: agent.post(path),
      patch: agent.patch(path),
      delete: agent.delete(path),
    }[method];
    return pendingRequest.set('Cookie', adminCookie).set(CSRF_HEADERS);
  };

  const saveDetails = (published = true, kind = 'privacy-policy') =>
    asAdmin('put', `/api/legal-pages/${kind}`).send({
      title: 'Privacy Policy',
      description: 'How we handle data.',
      published,
    });

  const addSection = (title: string, bodyHtml = '<p>Text</p>', extra: object = {}) =>
    asAdmin('post', '/api/legal-pages/privacy-policy/sections').send({ title, bodyHtml, ...extra });

  it('needs an admin', async () => {
    await request(fixture.application).get('/api/legal-pages/privacy-policy').expect(401);
    const memberCookie = fixture.buildSessionCookieHeader((await fixture.createUser('member')).id);
    await request(fixture.application)
      .get('/api/legal-pages/privacy-policy')
      .set('Cookie', memberCookie)
      .expect(403);
  });

  it('shows default details before anything was saved', async () => {
    const response = await asAdmin('get', '/api/legal-pages/terms-and-conditions').expect(200);
    expect(response.body.page).toMatchObject({
      kind: 'terms-and-conditions',
      title: 'Terms and Conditions',
      description: null,
      published: false,
      updatedAt: null,
    });
    expect(response.body.sections).toEqual([]);
  });

  it('rejects an unknown page kind and an empty title', async () => {
    await asAdmin('get', '/api/legal-pages/cookies').expect(422);
    await asAdmin('put', '/api/legal-pages/privacy-policy')
      .send({ title: ' ', description: null, published: false })
      .expect(422);
  });

  it('saves details twice (create then update)', async () => {
    await saveDetails(false).expect(200);
    const response = await asAdmin('put', '/api/legal-pages/privacy-policy')
      .send({ title: 'Privacy', description: null, published: true })
      .expect(200);
    expect(response.body.page).toMatchObject({
      title: 'Privacy',
      description: null,
      published: true,
    });
    expect(response.body.page.updatedAt).not.toBeNull();
  });

  it('adds sections with a slug from the title, in order, cleaning the html', async () => {
    const first = await addSection(
      'Data We Collect',
      '<p onclick="x()">Hi</p><script>1</script>',
    ).expect(201);
    const second = await addSection('Data We Collect').expect(201);
    expect(first.body.section).toMatchObject({
      slug: 'data-we-collect',
      bodyHtml: '<p>Hi</p>',
      sortOrder: 0,
    });
    expect(second.body.section).toMatchObject({ slug: 'data-we-collect-2', sortOrder: 1 });
    const page = await asAdmin('get', '/api/legal-pages/privacy-policy').expect(200);
    expect((page.body.sections as { slug: string }[]).map((section) => section.slug)).toEqual([
      'data-we-collect',
      'data-we-collect-2',
    ]);
  });

  it('refuses an empty body, a bad slug and a duplicated slug', async () => {
    await addSection('Empty', '<p> </p>').expect(422);
    await addSection('Bad', '<p>x</p>', { slug: 'Not Valid' }).expect(422);
    await addSection('One', '<p>x</p>', { slug: 'one' }).expect(201);
    await addSection('Two', '<p>x</p>', { slug: 'one' }).expect(409);
  });

  it('updates and deletes a section', async () => {
    const created = await addSection('One', '<p>x</p>', { slug: 'one' });
    await addSection('Two', '<p>y</p>', { slug: 'two' });
    const sectionId = created.body.section.id as string;
    const path = `/api/legal-pages/privacy-policy/sections/${sectionId}`;

    const updated = await asAdmin('patch', path)
      .send({ title: 'Uno', bodyHtml: '<h2>A</h2><p>b</p>' })
      .expect(200);
    expect(updated.body.section).toMatchObject({ title: 'Uno', slug: 'one' });
    await asAdmin('patch', path).send({ slug: 'two' }).expect(409);
    await asAdmin('patch', path).send({ slug: 'uno' }).expect(200);
    await asAdmin('patch', path).send({ bodyHtml: '<p></p>' }).expect(422);

    await asAdmin('delete', path).expect(204);
    await asAdmin('delete', path).expect(404);
    await asAdmin('patch', `/api/legal-pages/privacy-policy/sections/${randomUUID()}`)
      .send({ title: 'x' })
      .expect(404);
  });

  it('reorders sections only with the full list', async () => {
    const ids: string[] = [];
    for (const title of ['A', 'B', 'C']) {
      ids.push((await addSection(title)).body.section.id as string);
    }
    const path = '/api/legal-pages/privacy-policy/sections/order';
    await asAdmin('put', path)
      .send({ sectionIds: [ids[0]] })
      .expect(422);
    await asAdmin('put', path)
      .send({ sectionIds: [ids[0], ids[0], ids[1]] })
      .expect(422);
    await asAdmin('put', path)
      .send({ sectionIds: [ids[0], ids[1], randomUUID()] })
      .expect(422);
    const response = await asAdmin('put', path)
      .send({ sectionIds: [ids[2], ids[0], ids[1]] })
      .expect(200);
    expect((response.body.sections as { title: string }[]).map((section) => section.title)).toEqual(
      ['C', 'A', 'B'],
    );
  });

  it('limits the number of sections', async () => {
    for (let index = 0; index < 40; index += 1) {
      await addSection(`Section ${index}`).expect(201);
    }
    await addSection('One too many').expect(422);
  });

  describe('public page', () => {
    const readPublic = (kind = 'privacy-policy') =>
      request(fixture.application).get(`/api/public/legal-pages/${kind}`);

    it('is null when unpublished, empty or never saved', async () => {
      expect((await readPublic().expect(200)).body.legalPage).toBeNull();
      await saveDetails(true);
      expect((await readPublic().expect(200)).body.legalPage).toBeNull();
      await addSection('One');
      await saveDetails(false);
      expect((await readPublic().expect(200)).body.legalPage).toBeNull();
    });

    it('returns the page once published with at least one section', async () => {
      await addSection('One');
      await saveDetails(true);
      const response = await readPublic().expect(200);
      expect(response.body.legalPage.page).toMatchObject({
        title: 'Privacy Policy',
        published: true,
      });
      expect(response.body.legalPage.sections).toHaveLength(1);
    });

    it('rejects an unknown kind', async () => {
      await readPublic('cookies').expect(422);
    });
  });
});
