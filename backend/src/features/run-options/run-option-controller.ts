import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import {
  runOptionParametersSchema,
  saveDistanceOptionRequestSchema,
  savePaceOptionRequestSchema,
} from './run-option-schemas.js';
import type { RunOptionService } from './run-option-service.js';

export function createRunOptionController(runOptionService: RunOptionService) {
  return {
    listDistanceOptions: async (_request: Request, response: Response): Promise<void> => {
      response.status(200).json({ options: await runOptionService.listDistanceOptions() });
    },

    createDistanceOption: async (request: Request, response: Response): Promise<void> => {
      const input = parseWithSchema(saveDistanceOptionRequestSchema, request.body);
      response.status(201).json({ option: await runOptionService.createDistanceOption(input) });
    },

    updateDistanceOption: async (request: Request, response: Response): Promise<void> => {
      const { optionId } = parseWithSchema(runOptionParametersSchema, request.params);
      const input = parseWithSchema(saveDistanceOptionRequestSchema, request.body);
      response
        .status(200)
        .json({ option: await runOptionService.updateDistanceOption(optionId, input) });
    },

    deleteDistanceOption: async (request: Request, response: Response): Promise<void> => {
      const { optionId } = parseWithSchema(runOptionParametersSchema, request.params);
      await runOptionService.deleteDistanceOption(optionId);
      response.status(204).end();
    },

    listPaceOptions: async (_request: Request, response: Response): Promise<void> => {
      response.status(200).json({ options: await runOptionService.listPaceOptions() });
    },

    createPaceOption: async (request: Request, response: Response): Promise<void> => {
      const input = parseWithSchema(savePaceOptionRequestSchema, request.body);
      response.status(201).json({ option: await runOptionService.createPaceOption(input) });
    },

    updatePaceOption: async (request: Request, response: Response): Promise<void> => {
      const { optionId } = parseWithSchema(runOptionParametersSchema, request.params);
      const input = parseWithSchema(savePaceOptionRequestSchema, request.body);
      response
        .status(200)
        .json({ option: await runOptionService.updatePaceOption(optionId, input) });
    },

    deletePaceOption: async (request: Request, response: Response): Promise<void> => {
      const { optionId } = parseWithSchema(runOptionParametersSchema, request.params);
      await runOptionService.deletePaceOption(optionId);
      response.status(204).end();
    },
  };
}
