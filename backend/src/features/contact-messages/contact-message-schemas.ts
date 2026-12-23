import { z } from 'zod';

import { contactMessageStatusEnum } from '../../database/schema.js';

export const CONTACT_TOPICS = ['join-the-club', 'collaboration', 'event-support', 'other'] as const;

export const submitContactMessageRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  contact: z.string().trim().min(3).max(200),
  topic: z.enum(CONTACT_TOPICS),
  message: z.string().trim().min(5).max(2000),
  // A hidden field that people never see. Bots fill it in, so a filled value means a bot.
  website: z.string().max(200).optional(),
});

export const contactMessageIdParametersSchema = z.object({ messageId: z.uuid() });

export const listContactMessagesQuerySchema = z.object({
  status: z.enum(contactMessageStatusEnum.enumValues).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateContactMessageRequestSchema = z.object({
  status: z.enum(contactMessageStatusEnum.enumValues),
});

export type SubmitContactMessageRequest = z.infer<typeof submitContactMessageRequestSchema>;
