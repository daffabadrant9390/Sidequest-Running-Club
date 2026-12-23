import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import { updateSiteSettingsRequestSchema } from './site-settings-schemas.js';
import type { SiteSettingsService } from './site-settings-service.js';

export function createSiteSettingsController(siteSettingsService: SiteSettingsService) {
  return {
    getSettings: async (_request: Request, response: Response): Promise<void> => {
      response.status(200).json({ settings: await siteSettingsService.getSettings() });
    },

    updateSettings: async (request: Request, response: Response): Promise<void> => {
      const changes = parseWithSchema(updateSiteSettingsRequestSchema, request.body);
      response.status(200).json({ settings: await siteSettingsService.updateSettings(changes) });
    },
  };
}
