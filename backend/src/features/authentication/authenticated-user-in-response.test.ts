import type { Response } from 'express';

import { AuthenticationRequiredError } from '../../errors/application-error.js';
import { getAuthenticatedUser, setAuthenticatedUser } from './authenticated-user-in-response.js';

describe('authenticated user on the response', () => {
  const adminUser = {
    id: '0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11',
    email: 'admin@example.test',
    displayName: 'Admin',
    phoneNumber: null,
    role: 'admin' as const,
    mustChangePassword: false,
  };

  it('gives back the user that was set', () => {
    const response = { locals: {} } as Response;

    setAuthenticatedUser(response, adminUser);

    expect(getAuthenticatedUser(response)).toEqual(adminUser);
  });

  it('refuses to continue when nobody was set', () => {
    const response = { locals: {} } as Response;

    expect(() => getAuthenticatedUser(response)).toThrow(AuthenticationRequiredError);
  });
});
