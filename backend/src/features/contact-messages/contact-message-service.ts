import type { ContactMessageRow } from '../../database/schema.js';
import { ResourceNotFoundError } from '../../errors/application-error.js';
import type { ContactMessageRepository } from './contact-message-repository.js';
import type { SubmitContactMessageRequest } from './contact-message-schemas.js';

export interface ContactMessageResponse {
  id: string;
  name: string;
  contact: string;
  topic: string;
  message: string;
  status: ContactMessageRow['status'];
  createdAt: string;
}

export interface PagedContactMessages {
  messages: ContactMessageResponse[];
  page: number;
  pageSize: number;
  totalCount: number;
  /** All messages nobody has opened yet, whatever filter or page is shown. */
  newCount: number;
}

export interface ContactMessageService {
  submitMessage(input: SubmitContactMessageRequest): Promise<void>;
  listMessages(filter: {
    status?: ContactMessageRow['status'] | undefined;
    page: number;
    pageSize: number;
  }): Promise<PagedContactMessages>;
  updateMessageStatus(
    messageId: string,
    status: ContactMessageRow['status'],
  ): Promise<ContactMessageResponse>;
  countNewMessages(): Promise<number>;
}

function toContactMessageResponse(messageRow: ContactMessageRow): ContactMessageResponse {
  return {
    id: messageRow.id,
    name: messageRow.name,
    contact: messageRow.contact,
    topic: messageRow.topic,
    message: messageRow.body,
    status: messageRow.status,
    createdAt: messageRow.createdAt.toISOString(),
  };
}

export function createContactMessageService(dependencies: {
  contactMessageRepository: ContactMessageRepository;
}): ContactMessageService {
  const { contactMessageRepository } = dependencies;

  return {
    async submitMessage(input) {
      // The hidden field is filled in by bots only. Pretend it worked, store nothing.
      if (input.website) {
        return;
      }
      await contactMessageRepository.insertMessage({
        name: input.name,
        contact: input.contact,
        topic: input.topic,
        body: input.message,
      });
    },

    async listMessages({ status, page, pageSize }) {
      const [{ messages, totalCount }, newCount] = await Promise.all([
        contactMessageRepository.listMessages({
          status,
          limit: pageSize,
          offset: (page - 1) * pageSize,
        }),
        contactMessageRepository.countNewMessages(),
      ]);
      return {
        messages: messages.map(toContactMessageResponse),
        page,
        pageSize,
        totalCount,
        newCount,
      };
    },

    async updateMessageStatus(messageId, status) {
      if (!(await contactMessageRepository.findMessageById(messageId))) {
        throw new ResourceNotFoundError('MESSAGE_NOT_FOUND', 'This message does not exist.');
      }
      return toContactMessageResponse(
        await contactMessageRepository.updateMessageStatus(messageId, status),
      );
    },

    countNewMessages: () => contactMessageRepository.countNewMessages(),
  };
}
