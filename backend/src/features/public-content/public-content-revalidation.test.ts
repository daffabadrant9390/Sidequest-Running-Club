import express from 'express';
import { pino } from 'pino';
import request from 'supertest';

import {
  createPublicContentRevalidator,
  createRevalidateAfterChange,
  REVALIDATION_SECRET_HEADER,
} from './public-content-revalidation.js';

const silentLogger = pino({ level: 'silent' });

describe('createPublicContentRevalidator', () => {
  it('posts the secret to the frontend', async () => {
    const fetchImplementation = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    const revalidate = createPublicContentRevalidator({
      frontendUrl: 'https://site.example.test/some/path',
      secret: 'shared-secret',
      logger: silentLogger,
      fetchImplementation,
    });

    await revalidate();

    expect(fetchImplementation).toHaveBeenCalledWith(
      'https://site.example.test/revalidate-public-content',
      expect.objectContaining({
        method: 'POST',
        headers: { [REVALIDATION_SECRET_HEADER]: 'shared-secret' },
      }),
    );
  });

  it('sends nothing when no secret is set', async () => {
    const fetchImplementation = jest.fn();
    const revalidate = createPublicContentRevalidator({
      frontendUrl: 'https://site.example.test',
      secret: undefined,
      logger: silentLogger,
      fetchImplementation,
    });

    await revalidate();

    expect(fetchImplementation).not.toHaveBeenCalled();
  });

  it('logs a refusal and a network failure without throwing', async () => {
    const warning = jest.spyOn(silentLogger, 'warn');
    const refused = createPublicContentRevalidator({
      frontendUrl: 'https://site.example.test',
      secret: 'shared-secret',
      logger: silentLogger,
      fetchImplementation: jest.fn().mockResolvedValue({ ok: false, status: 401 }),
    });
    const unreachable = createPublicContentRevalidator({
      frontendUrl: 'https://site.example.test',
      secret: 'shared-secret',
      logger: silentLogger,
      fetchImplementation: jest.fn().mockRejectedValue(new Error('offline')),
    });

    await expect(refused()).resolves.toBeUndefined();
    await expect(unreachable()).resolves.toBeUndefined();
    expect(warning).toHaveBeenCalledTimes(2);
  });
});

describe('createRevalidateAfterChange', () => {
  function buildApplication(revalidate: jest.Mock) {
    const application = express();
    application.use(createRevalidateAfterChange(revalidate));
    application.get('/items', (_request, response) => {
      response.json({ ok: true });
    });
    application.post('/items', (_request, response) => {
      response.status(201).json({ ok: true });
    });
    application.delete('/items', (_request, response) => {
      response.status(204).end();
    });
    application.put('/items', (_request, response) => {
      response.status(422).json({ ok: false });
    });
    return application;
  }

  it('refreshes the frontend before answering a successful change', async () => {
    const revalidate = jest.fn().mockResolvedValue(undefined);
    const application = buildApplication(revalidate);

    const created = await request(application).post('/items');
    const deleted = await request(application).delete('/items');

    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true });
    expect(deleted.status).toBe(204);
    expect(revalidate).toHaveBeenCalledTimes(2);
  });

  it('does nothing for reads and for failed changes', async () => {
    const revalidate = jest.fn().mockResolvedValue(undefined);
    const application = buildApplication(revalidate);

    await request(application).get('/items');
    const failed = await request(application).put('/items');

    expect(failed.status).toBe(422);
    expect(revalidate).not.toHaveBeenCalled();
  });
});
