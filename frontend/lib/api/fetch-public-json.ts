import type { z } from "zod";

import { ApiError } from "./api-error";

const LOCAL_BACKEND_URL = "http://localhost:4000";

interface FetchPublicJsonOptions<ResponseSchema extends z.ZodType> {
  /** A path of the public API, such as "/api/public/gallery". */
  path: string;
  responseSchema: ResponseSchema;
}

/**
 * Reads public content from the backend while a page is rendered on the server. The browser is not
 * involved, so the address of the backend comes from the environment, the same one the /api
 * rewrite uses. The answer is checked against a Zod schema before anything uses it.
 */
export async function fetchPublicJson<ResponseSchema extends z.ZodType>({
  path,
  responseSchema,
}: FetchPublicJsonOptions<ResponseSchema>): Promise<z.infer<ResponseSchema>> {
  const backendUrl = (process.env.BACKEND_URL?.trim() || LOCAL_BACKEND_URL).replace(/\/$/, "");
  const response = await fetch(`${backendUrl}${path}`, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      "UPSTREAM_ERROR",
      "The content could not be loaded from the server.",
    );
  }
  const parsedBody = responseSchema.safeParse(await response.json().catch(() => null));
  if (!parsedBody.success) {
    throw new ApiError(
      response.status,
      "UNEXPECTED_RESPONSE",
      "The server answered in a way we did not expect.",
    );
  }
  return parsedBody.data;
}
