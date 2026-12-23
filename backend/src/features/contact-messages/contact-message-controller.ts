import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import {
  contactMessageIdParametersSchema,
  listContactMessagesQuerySchema,
  submitContactMessageRequestSchema,
  updateContactMessageRequestSchema,
} from './contact-message-schemas.js';
import type { ContactMessageService } from './contact-message-service.js';

export function createContactMessageController(contactMessageService: ContactMessageService) {
  return {
    /** Public: the contact form. Always answers 201, also for a bot, so bots learn nothing. */
    submitMessage: async (request: Request, response: Response): Promise<void> => {
      const messageInput = parseWithSchema(submitContactMessageRequestSchema, request.body);
      await contactMessageService.submitMessage(messageInput);
      response.status(201).json({ received: true });
    },

    listMessages: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listContactMessagesQuerySchema, request.query);
      response.status(200).json(await contactMessageService.listMessages(listFilter));
    },

    updateMessage: async (request: Request, response: Response): Promise<void> => {
      const { messageId } = parseWithSchema(contactMessageIdParametersSchema, request.params);
      const { status } = parseWithSchema(updateContactMessageRequestSchema, request.body);
      response.status(200).json({
        message: await contactMessageService.updateMessageStatus(messageId, status),
      });
    },
  };
}
