import { z } from "zod";

export const contactMessageStatusSchema = z.enum(["new", "read", "archived"]);

export const contactMessageSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  contact: z.string(),
  topic: z.string(),
  message: z.string(),
  status: contactMessageStatusSchema,
  createdAt: z.string(),
});

export const contactMessageListResponseSchema = z.object({
  messages: z.array(contactMessageSchema),
  page: z.number(),
  pageSize: z.number(),
  totalCount: z.number(),
  newCount: z.number(),
});

export const contactMessageResponseSchema = z.object({ message: contactMessageSchema });

export type ContactMessageStatus = z.infer<typeof contactMessageStatusSchema>;
export type ContactMessage = z.infer<typeof contactMessageSchema>;
export type ContactMessageList = z.infer<typeof contactMessageListResponseSchema>;

const TOPIC_LABELS: Record<string, string> = {
  "join-the-club": "Join the club",
  collaboration: "Collaboration or sponsorship",
  "event-support": "Event or race support",
  other: "Other",
};

export function getTopicLabel(topic: string): string {
  return TOPIC_LABELS[topic] ?? topic;
}
