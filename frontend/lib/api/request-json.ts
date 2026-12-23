import { z } from "zod";

import { ApiError } from "./api-error";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  path: string;
  method?: HttpMethod;
  body?: unknown;
}

const errorBodySchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

// The backend refuses writes without this header, which blocks cross-site form posts.
const CSRF_HEADER_NAME = "X-CSRF-Protection";

async function sendRequest({ path, method = "GET", body }: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (method !== "GET") {
    headers[CSRF_HEADER_NAME] = "1";
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Cannot reach the server. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    const errorBody = errorBodySchema.safeParse(await response.json().catch(() => null));
    if (errorBody.success) {
      throw new ApiError(response.status, errorBody.data.error.code, errorBody.data.error.message);
    }
    throw new ApiError(
      response.status,
      "UNEXPECTED_RESPONSE",
      "Something went wrong. Please try again.",
    );
  }
  return response;
}

/** Calls the backend and checks the answer against a Zod schema before anything uses it. */
export async function requestJson<ResponseSchema extends z.ZodType>(
  options: RequestOptions & { responseSchema: ResponseSchema },
): Promise<z.infer<ResponseSchema>> {
  const response = await sendRequest(options);
  const parsedBody = options.responseSchema.safeParse(await response.json().catch(() => null));
  if (!parsedBody.success) {
    throw new ApiError(
      response.status,
      "UNEXPECTED_RESPONSE",
      "The server answered in a way we did not expect.",
    );
  }
  return parsedBody.data;
}

/** For answers without a body, such as 204 after a log-out or a delete. */
export async function requestNoContent(options: RequestOptions): Promise<void> {
  await sendRequest(options);
}

/** For file downloads such as the registrations CSV. The name comes from the answer's headers. */
export async function requestFile(
  options: RequestOptions,
): Promise<{ fileBlob: Blob; fileName: string | null }> {
  const response = await sendRequest(options);
  const contentDisposition = response.headers.get("Content-Disposition") ?? "";
  const fileName = /filename="?([^";]+)"?/i.exec(contentDisposition)?.[1] ?? null;
  return { fileBlob: await response.blob(), fileName };
}
