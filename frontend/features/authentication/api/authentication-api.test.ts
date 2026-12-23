import { ApiError } from "@/lib/api/api-error";
import { requestJson, requestNoContent } from "@/lib/api/request-json";

import { changeOwnPassword, getCurrentUser, logIn, logOut } from "./authentication-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const requestNoContentMock = jest.mocked(requestNoContent);

const user = {
  id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
  email: "admin@example.test",
  displayName: "Admin",
  phoneNumber: null,
  role: "admin" as const,
  mustChangePassword: false,
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe("authentication api", () => {
  it("logs in and returns the user", async () => {
    requestJsonMock.mockResolvedValue({ user });

    await expect(logIn({ email: "a@b.test", password: "secret" })).resolves.toEqual(user);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        path: "/api/authentication/log-in",
        method: "POST",
        body: { email: "a@b.test", password: "secret" },
      }),
    );
  });

  it("logs out", async () => {
    requestNoContentMock.mockResolvedValue();

    await logOut();

    expect(requestNoContentMock).toHaveBeenCalledWith({
      path: "/api/authentication/log-out",
      method: "POST",
    });
  });

  it("returns the current user", async () => {
    requestJsonMock.mockResolvedValue({ user });

    await expect(getCurrentUser()).resolves.toEqual(user);
  });

  it("returns null when nobody is signed in", async () => {
    requestJsonMock.mockRejectedValue(new ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in."));

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("passes on other failures", async () => {
    requestJsonMock.mockRejectedValue(new ApiError(500, "INTERNAL_SERVER_ERROR", "Broken."));

    await expect(getCurrentUser()).rejects.toMatchObject({ statusCode: 500 });
  });

  it("changes the password", async () => {
    requestJsonMock.mockResolvedValue({ user });

    await expect(
      changeOwnPassword({ currentPassword: "old-password", newPassword: "a-brand-new-password" }),
    ).resolves.toEqual(user);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/api/authentication/change-password", method: "POST" }),
    );
  });
});
