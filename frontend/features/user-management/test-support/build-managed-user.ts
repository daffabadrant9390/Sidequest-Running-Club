import type { ManagedUser } from "../api/user-management-schemas";

/** A person as the backend returns them, for tests. Pass only what the test cares about. */
export function buildManagedUser(overrides: Partial<ManagedUser> = {}): ManagedUser {
  return {
    id: "6f1d6b0e-2c1a-4b0f-9d55-3a1b7f9d0c01",
    displayName: "Rina Putri",
    email: "rina@example.test",
    phoneNumber: "+628123456789",
    role: "member",
    mustChangePassword: false,
    createdAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}
