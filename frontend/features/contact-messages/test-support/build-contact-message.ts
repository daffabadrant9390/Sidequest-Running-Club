import type { ContactMessage } from "../api/contact-message-schemas";

/** A message as the backend returns it, for tests. */
export function buildContactMessage(overrides: Partial<ContactMessage> = {}): ContactMessage {
  return {
    id: "6f1d2c3b-4a5e-4b7c-8d9e-0a1b2c3d4e5f",
    name: "Rani",
    contact: "rani@example.test",
    topic: "join-the-club",
    message: "Can I join the next run?",
    status: "new",
    createdAt: "2026-12-20T03:00:00.000Z",
    ...overrides,
  };
}
