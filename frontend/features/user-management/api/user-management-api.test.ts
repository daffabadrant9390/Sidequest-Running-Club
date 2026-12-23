import { requestJson, requestNoContent } from "@/lib/api/request-json";

import { buildManagedUser } from "../test-support/build-managed-user";
import {
  createUser,
  deleteUser,
  listUsers,
  resetUserPassword,
  updateUser,
  USERS_PAGE_SIZE,
} from "./user-management-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const requestNoContentMock = jest.mocked(requestNoContent);
const person = buildManagedUser();

beforeEach(() => {
  jest.resetAllMocks();
});

describe("user management api", () => {
  it("lists people with only the filters that are set", async () => {
    requestJsonMock.mockResolvedValue({ users: [], page: 1, pageSize: 20, totalCount: 0 });

    await listUsers({ search: "  rina ", role: "admin", page: 2 });
    await listUsers({ search: " ", role: "all", page: 1 });

    const [firstCall, secondCall] = requestJsonMock.mock.calls.map(([options]) => options.path);
    expect(firstCall).toBe(`/api/users?page=2&pageSize=${USERS_PAGE_SIZE}&search=rina&role=admin`);
    expect(secondCall).toBe(`/api/users?page=1&pageSize=${USERS_PAGE_SIZE}`);
  });

  it("adds a person and sends no phone number as null", async () => {
    requestJsonMock.mockResolvedValue({ user: person });

    await expect(
      createUser({
        displayName: "Rina",
        email: "rina@example.test",
        phoneNumber: undefined,
        role: "member",
        temporaryPassword: "Lari-pagi-2026",
      }),
    ).resolves.toEqual(person);

    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        path: "/api/users",
        method: "POST",
        body: expect.objectContaining({ phoneNumber: null }) as unknown,
      }),
    );
  });

  it("changes a person", async () => {
    requestJsonMock.mockResolvedValue({ user: person });

    await updateUser(person.id, { displayName: "Rina", email: "r@e.test", phoneNumber: null });

    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/api/users/${person.id}`, method: "PATCH" }),
    );
  });

  it("resets a password", async () => {
    requestJsonMock.mockResolvedValue({ user: person });

    await resetUserPassword(person.id, "Lari-pagi-2026");

    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        path: `/api/users/${person.id}/reset-password`,
        body: { temporaryPassword: "Lari-pagi-2026" },
      }),
    );
  });

  it("removes a person", async () => {
    requestNoContentMock.mockResolvedValue();

    await deleteUser(person.id);

    expect(requestNoContentMock).toHaveBeenCalledWith({
      path: `/api/users/${person.id}`,
      method: "DELETE",
    });
  });
});
