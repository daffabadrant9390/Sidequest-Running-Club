import { requestJson } from "@/lib/api/request-json";

import {
  contactMessageListResponseSchema,
  contactMessageResponseSchema,
  type ContactMessage,
  type ContactMessageList,
  type ContactMessageStatus,
} from "./contact-message-schemas";

export const MESSAGES_PAGE_SIZE = 20;

export interface ContactMessageFilter {
  status: ContactMessageStatus | "all";
  page: number;
  pageSize?: number;
}

export async function listContactMessages(
  filter: ContactMessageFilter,
): Promise<ContactMessageList> {
  const queryParameters = new URLSearchParams({
    page: String(filter.page),
    pageSize: String(filter.pageSize ?? MESSAGES_PAGE_SIZE),
  });
  if (filter.status !== "all") {
    queryParameters.set("status", filter.status);
  }
  return requestJson({
    path: `/api/messages?${queryParameters.toString()}`,
    responseSchema: contactMessageListResponseSchema,
  });
}

export async function updateContactMessageStatus(
  messageId: string,
  status: ContactMessageStatus,
): Promise<ContactMessage> {
  const { message } = await requestJson({
    path: `/api/messages/${messageId}`,
    method: "PATCH",
    body: { status },
    responseSchema: contactMessageResponseSchema,
  });
  return message;
}
