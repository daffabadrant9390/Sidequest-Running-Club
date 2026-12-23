import { ApiError } from "@/lib/api/api-error";
import { requestJson, requestNoContent } from "@/lib/api/request-json";

import { userResponseSchema, type SignedInUser } from "./authentication-schemas";

export async function logIn(credentials: {
  email: string;
  password: string;
}): Promise<SignedInUser> {
  const { user } = await requestJson({
    path: "/api/authentication/log-in",
    method: "POST",
    body: credentials,
    responseSchema: userResponseSchema,
  });
  return user;
}

export async function logOut(): Promise<void> {
  await requestNoContent({ path: "/api/authentication/log-out", method: "POST" });
}

/** Returns null when nobody is signed in, so the caller can send the person to the log-in page. */
export async function getCurrentUser(): Promise<SignedInUser | null> {
  try {
    const { user } = await requestJson({
      path: "/api/authentication/current-user",
      responseSchema: userResponseSchema,
    });
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      return null;
    }
    throw error;
  }
}

export async function changeOwnPassword(passwords: {
  currentPassword: string;
  newPassword: string;
}): Promise<SignedInUser> {
  const { user } = await requestJson({
    path: "/api/authentication/change-password",
    method: "POST",
    body: passwords,
    responseSchema: userResponseSchema,
  });
  return user;
}
