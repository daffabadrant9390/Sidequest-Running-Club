import { randomUUID } from 'node:crypto';

import request from 'supertest';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { createContactMessageRepository } from './contact-message-repository.js';
import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

const VALID_MESSAGE = {
  name: 'Rani',
  contact: 'rani@example.test',
  topic: 'join-the-club',
  message: 'Can I join the next run?',
};

describe('contact messages API', () => {
  let fixture: Fixture;
  let adminCookie: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    adminCookie = fixture.buildSessionCookieHeader((await fixture.createUser('admin')).id);
  });

  const sendMessage = (body: object) =>
    request(fixture.application).post('/api/public/messages').set(CSRF_HEADERS).send(body);

  it('stores a message from a visitor and lists it with the new count', async () => {
    expect((await sendMessage(VALID_MESSAGE)).status).toBe(201);

    const listResponse = await request(fixture.application)
      .get('/api/messages?status=new')
      .set('Cookie', adminCookie);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.messages).toHaveLength(1);
    expect(listResponse.body.messages[0]).toMatchObject({
      name: 'Rani',
      message: 'Can I join the next run?',
      status: 'new',
    });
    expect(listResponse.body.newCount).toBe(1);
  });

  it('stores nothing when the hidden field is filled in, but still answers 201', async () => {
    expect((await sendMessage({ ...VALID_MESSAGE, website: 'http://spam.test' })).status).toBe(201);

    const listResponse = await request(fixture.application)
      .get('/api/messages')
      .set('Cookie', adminCookie);
    expect(listResponse.body.totalCount).toBe(0);
  });

  it('rejects an incomplete message', async () => {
    expect((await sendMessage({ ...VALID_MESSAGE, topic: 'spam' })).status).toBe(422);
    expect((await sendMessage({ ...VALID_MESSAGE, message: 'hi' })).status).toBe(422);
  });

  it('marks a message as read and archived', async () => {
    await sendMessage(VALID_MESSAGE);
    const messageId = (
      await request(fixture.application).get('/api/messages').set('Cookie', adminCookie)
    ).body.messages[0].id;

    const readResponse = await request(fixture.application)
      .patch(`/api/messages/${messageId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ status: 'read' });
    expect(readResponse.status).toBe(200);
    expect(readResponse.body.message.status).toBe('read');

    const archivedList = await request(fixture.application)
      .get('/api/messages?status=archived')
      .set('Cookie', adminCookie);
    expect(archivedList.body.messages).toHaveLength(0);
    expect(archivedList.body.newCount).toBe(0);
  });

  it('answers 404 for a message that does not exist', async () => {
    const response = await request(fixture.application)
      .patch('/api/messages/7d5f7b0e-6f43-4d3a-9d0b-2f6a3a5c1e11')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ status: 'read' });
    expect(response.status).toBe(404);
  });

  it('keeps the inbox closed to signed-out people', async () => {
    expect((await request(fixture.application).get('/api/messages')).status).toBe(401);
  });

  // Defensive paths of the repository that the routes never reach.
  it('fails clearly when the message to update is missing', async () => {
    const repository = createContactMessageRepository(fixture.database);
    await expect(repository.updateMessageStatus(randomUUID(), 'read')).rejects.toThrow(
      'does not exist',
    );
  });

  it('fails clearly when saving a message returns no row', async () => {
    const databaseReturningNothing = {
      insert: () => ({ values: () => ({ returning: () => Promise.resolve([]) }) }),
    } as unknown as DatabaseConnection;
    await expect(
      createContactMessageRepository(databaseReturningNothing).insertMessage({
        name: 'Rani',
        contact: 'rani@example.test',
        topic: 'other',
        body: 'Hello',
      }),
    ).rejects.toThrow('returned no row');
  });

  it('finds nothing in an empty inbox', async () => {
    const repository = createContactMessageRepository(fixture.database);
    expect(await repository.findMessageById(randomUUID())).toBeNull();
    expect(await repository.countNewMessages()).toBe(0);
  });
});
