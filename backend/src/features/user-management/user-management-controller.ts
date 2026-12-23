import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import { getAuthenticatedUser } from '../authentication/authenticated-user-in-response.js';
import {
  createUserRequestSchema,
  listUsersQuerySchema,
  resetPasswordRequestSchema,
  updateUserRequestSchema,
  userIdParametersSchema,
} from './user-management-schemas.js';
import type { UserManagementService } from './user-management-service.js';

export function createUserManagementController(userManagementService: UserManagementService) {
  return {
    listUsers: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listUsersQuerySchema, request.query);
      response.status(200).json(await userManagementService.listUsers(listFilter));
    },

    createUser: async (request: Request, response: Response): Promise<void> => {
      const userInput = parseWithSchema(createUserRequestSchema, request.body);
      response.status(201).json({ user: await userManagementService.createUser(userInput) });
    },

    updateUser: async (request: Request, response: Response): Promise<void> => {
      const { userId } = parseWithSchema(userIdParametersSchema, request.params);
      const userInput = parseWithSchema(updateUserRequestSchema, request.body);
      const updatedUser = await userManagementService.updateUser(
        userId,
        userInput,
        getAuthenticatedUser(response),
      );
      response.status(200).json({ user: updatedUser });
    },

    resetPassword: async (request: Request, response: Response): Promise<void> => {
      const { userId } = parseWithSchema(userIdParametersSchema, request.params);
      const { temporaryPassword } = parseWithSchema(resetPasswordRequestSchema, request.body);
      const updatedUser = await userManagementService.resetPassword(userId, temporaryPassword);
      response.status(200).json({ user: updatedUser });
    },

    deleteUser: async (request: Request, response: Response): Promise<void> => {
      const { userId } = parseWithSchema(userIdParametersSchema, request.params);
      await userManagementService.deleteUser(userId, getAuthenticatedUser(response));
      response.status(204).end();
    },
  };
}
