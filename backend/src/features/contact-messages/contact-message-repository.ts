import { and, count, desc, eq } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { contactMessages, type ContactMessageRow } from '../../database/schema.js';

export type NewContactMessage = Pick<
  typeof contactMessages.$inferInsert,
  'name' | 'contact' | 'topic' | 'body'
>;

export interface ContactMessageRepository {
  insertMessage(newMessage: NewContactMessage): Promise<ContactMessageRow>;
  findMessageById(messageId: string): Promise<ContactMessageRow | null>;
  updateMessageStatus(
    messageId: string,
    status: ContactMessageRow['status'],
  ): Promise<ContactMessageRow>;
  listMessages(filter: {
    status: ContactMessageRow['status'] | undefined;
    limit: number;
    offset: number;
  }): Promise<{ messages: ContactMessageRow[]; totalCount: number }>;
  countNewMessages(): Promise<number>;
}

export function createContactMessageRepository(
  database: DatabaseConnection,
): ContactMessageRepository {
  return {
    async insertMessage(newMessage) {
      const [insertedMessage] = await database
        .insert(contactMessages)
        .values(newMessage)
        .returning();
      if (!insertedMessage) {
        throw new Error('Inserting a contact message returned no row.');
      }
      return insertedMessage;
    },

    async findMessageById(messageId) {
      const [foundMessage] = await database
        .select()
        .from(contactMessages)
        .where(eq(contactMessages.id, messageId));
      return foundMessage ?? null;
    },

    async updateMessageStatus(messageId, status) {
      const [updatedMessage] = await database
        .update(contactMessages)
        .set({ status })
        .where(eq(contactMessages.id, messageId))
        .returning();
      if (!updatedMessage) {
        throw new Error(`Contact message ${messageId} does not exist.`);
      }
      return updatedMessage;
    },

    async listMessages({ status, limit, offset }) {
      const filterCondition = status ? eq(contactMessages.status, status) : undefined;
      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(contactMessages)
          .where(filterCondition)
          .orderBy(desc(contactMessages.createdAt))
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(contactMessages).where(filterCondition),
      ]);
      return { messages: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },

    async countNewMessages() {
      const [countRow] = await database
        .select({ newCount: count() })
        .from(contactMessages)
        .where(and(eq(contactMessages.status, 'new')));
      return countRow?.newCount ?? 0;
    },
  };
}
