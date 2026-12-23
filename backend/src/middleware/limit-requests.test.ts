import express from 'express';
import request from 'supertest';

import { pino } from 'pino';

import { createErrorHandler } from './handle-errors.js';
import { createRequestLimiter } from './limit-requests.js';

describe('createRequestLimiter', () => {
  it('answers 429 with the given code after too many requests', async () => {
    const application = express();
    application.get(
      '/',
      createRequestLimiter({
        maxRequests: 1,
        windowInMilliseconds: 60_000,
        errorCode: 'SLOW_DOWN',
        errorMessage: 'Slow down.',
      }),
      (_request, response) => {
        response.json({ ok: true });
      },
    );
    application.use(createErrorHandler(pino({ level: 'silent' })));

    expect((await request(application).get('/')).status).toBe(200);
    const blocked = await request(application).get('/');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('SLOW_DOWN');
  });
});
