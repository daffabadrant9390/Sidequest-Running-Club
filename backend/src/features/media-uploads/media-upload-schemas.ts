import { z } from 'zod';

import { mediaPurposeEnum } from '../../database/schema.js';

const mediaPurposeSchema = z.enum(mediaPurposeEnum.enumValues);

export const createUploadRequestSchema = z.object({
  purpose: mediaPurposeSchema,
  originalFileName: z.string().trim().min(1).max(200),
  contentType: z.string().trim().toLowerCase().min(1).max(100),
  sizeInBytes: z.number().int().positive(),
  /** The date the run is held (YYYY-MM-DD). Run images are saved in a folder named after it. */
  runDate: z.iso.date().optional(),
});

export const mediaAssetIdParametersSchema = z.object({
  mediaAssetId: z.uuid(),
});

export const listMediaAssetsQuerySchema = z.object({
  purpose: mediaPurposeSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});
