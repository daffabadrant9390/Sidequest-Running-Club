import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import {
  createLegalSectionRequestSchema,
  legalPageKindParametersSchema,
  legalSectionParametersSchema,
  reorderLegalSectionsRequestSchema,
  saveLegalPageDetailsRequestSchema,
  updateLegalSectionRequestSchema,
} from './legal-page-schemas.js';
import type { LegalPageService } from './legal-page-service.js';

export function createLegalPageController(legalPageService: LegalPageService) {
  return {
    getPageForDashboard: async (request: Request, response: Response): Promise<void> => {
      const { kind } = parseWithSchema(legalPageKindParametersSchema, request.params);
      response.status(200).json(await legalPageService.getPageForDashboard(kind));
    },

    getPublishedPage: async (request: Request, response: Response): Promise<void> => {
      const { kind } = parseWithSchema(legalPageKindParametersSchema, request.params);
      response.status(200).json({ legalPage: await legalPageService.getPublishedPage(kind) });
    },

    saveDetails: async (request: Request, response: Response): Promise<void> => {
      const { kind } = parseWithSchema(legalPageKindParametersSchema, request.params);
      const details = parseWithSchema(saveLegalPageDetailsRequestSchema, request.body);
      response.status(200).json({ page: await legalPageService.saveDetails(kind, details) });
    },

    createSection: async (request: Request, response: Response): Promise<void> => {
      const { kind } = parseWithSchema(legalPageKindParametersSchema, request.params);
      const sectionInput = parseWithSchema(createLegalSectionRequestSchema, request.body);
      response
        .status(201)
        .json({ section: await legalPageService.createSection(kind, sectionInput) });
    },

    updateSection: async (request: Request, response: Response): Promise<void> => {
      const { kind, sectionId } = parseWithSchema(legalSectionParametersSchema, request.params);
      const sectionInput = parseWithSchema(updateLegalSectionRequestSchema, request.body);
      response
        .status(200)
        .json({ section: await legalPageService.updateSection(kind, sectionId, sectionInput) });
    },

    deleteSection: async (request: Request, response: Response): Promise<void> => {
      const { kind, sectionId } = parseWithSchema(legalSectionParametersSchema, request.params);
      await legalPageService.deleteSection(kind, sectionId);
      response.status(204).end();
    },

    reorderSections: async (request: Request, response: Response): Promise<void> => {
      const { kind } = parseWithSchema(legalPageKindParametersSchema, request.params);
      const { sectionIds } = parseWithSchema(reorderLegalSectionsRequestSchema, request.body);
      response
        .status(200)
        .json({ sections: await legalPageService.reorderSections(kind, sectionIds) });
    },
  };
}
