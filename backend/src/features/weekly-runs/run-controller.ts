import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import { getAuthenticatedUser } from '../authentication/authenticated-user-in-response.js';
import {
  createRunRequestSchema,
  listPublishedRunsQuerySchema,
  listRunsQuerySchema,
  runIdParametersSchema,
  updateRunRequestSchema,
} from './run-schemas.js';
import type { RunService } from './run-service.js';

export function createRunController(runService: RunService) {
  return {
    createRun: async (request: Request, response: Response): Promise<void> => {
      const runInput = parseWithSchema(createRunRequestSchema, request.body);
      const createdRun = await runService.createRun(runInput, getAuthenticatedUser(response));
      response.status(201).json({ run: createdRun });
    },

    updateRun: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      const runInput = parseWithSchema(updateRunRequestSchema, request.body);
      response.status(200).json({ run: await runService.updateRun(runId, runInput) });
    },

    getRun: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      response.status(200).json({ run: await runService.getRun(runId) });
    },

    listRuns: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listRunsQuerySchema, request.query);
      response.status(200).json(await runService.listRuns(listFilter));
    },

    publishRun: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      response.status(200).json({ run: await runService.publishRun(runId) });
    },

    unpublishRun: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      response.status(200).json({ run: await runService.unpublishRun(runId) });
    },

    archiveRun: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      response.status(200).json({ run: await runService.archiveRun(runId) });
    },

    duplicateRun: async (request: Request, response: Response): Promise<void> => {
      const { runId } = parseWithSchema(runIdParametersSchema, request.params);
      const duplicatedRun = await runService.duplicateRun(runId, getAuthenticatedUser(response));
      response.status(201).json({ run: duplicatedRun });
    },

    /** Public: the run shown on the home page and the Weekly Run page. `run` is null when none. */
    getNextPublishedRun: async (_request: Request, response: Response): Promise<void> => {
      response.status(200).json({ run: await runService.getNextPublishedRun() });
    },

    /** Public: published runs for the calendar. */
    listPublishedRuns: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listPublishedRunsQuerySchema, request.query);
      response.status(200).json(await runService.listPublishedRuns(listFilter));
    },
  };
}
