import type { Registration } from "../api/registration-schemas";

/** A registration as the backend returns it, for tests. Pass only what the test cares about. */
export function buildRegistration(overrides: Partial<Registration> = {}): Registration {
  return {
    id: "9d8c7b6a-1111-4222-8333-444455556666",
    runId: "3c2b1a90-7d4e-4f6a-8b1c-2d3e4f5a6b7c",
    fullName: "Budi Santoso",
    email: "budi@example.test",
    whatsappNumber: "+628123456789",
    instagramHandle: "budi.runs",
    distance: "10K",
    paceGroup: "Easy",
    isFirstTime: false,
    note: null,
    status: "registered",
    createdAt: "2026-12-20T03:30:00.000Z",
    ...overrides,
  };
}
