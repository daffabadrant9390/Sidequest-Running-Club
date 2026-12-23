import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import { runIdParametersSchema } from '../weekly-runs/run-schemas.js';
import {
  listRegistrationsQuerySchema,
  registrationParametersSchema,
  submitRegistrationRequestSchema,
  updateRegistrationStatusRequestSchema,
} from './registration-schemas.js';
import type { RegistrationService } from './registration-service.js';

export function createRegistrationController(registrationService: RegistrationService) {
  return {
    /** Public: the registration form. 201 for a new registration, 200 when the number was already in. */
    submitRegistration: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      const registrationInput = parseWithSchema(submitRegistrationRequestSchema, request.body);

      const { receipt, wasAlreadyRegistered } = await registrationService.submitRegistration(
        runId,
        registrationInput,
      );
      response
        .status(wasAlreadyRegistered ? 200 : 201)
        .json({ registration: receipt, wasAlreadyRegistered });
    },

    listRegistrations: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      const listFilter = parseWithSchema(listRegistrationsQuerySchema, request.query);
      response.status(200).json(await registrationService.listRegistrations(runId, listFilter));
    },

    exportRegistrations: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      const { fileName, csvText } = await registrationService.exportRegistrationsCsv(runId);

      response
        .status(200)
        .setHeader('Content-Type', 'text/csv; charset=utf-8')
        .setHeader('Content-Disposition', `attachment; filename="${fileName}"`)
        .send(csvText);
    },

    updateRegistrationStatus: async (request: Request, response: Response): Promise<void> => {
      const { runId, registrationId } = parseWithSchema(
        registrationParametersSchema,
        request.params,
      );
      const { status } = parseWithSchema(updateRegistrationStatusRequestSchema, request.body);
      const updatedRegistration = await registrationService.updateRegistrationStatus(
        runId,
        registrationId,
        status,
      );
      response.status(200).json({ registration: updatedRegistration });
    },

    deleteRegistration: async (request: Request, response: Response): Promise<void> => {
      const { runId, registrationId } = parseWithSchema(
        registrationParametersSchema,
        request.params,
      );
      await registrationService.deleteRegistration(runId, registrationId);
      response.status(204).end();
    },
  };
}
