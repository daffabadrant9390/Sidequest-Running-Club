import { z } from "zod";

import { ApiError } from "./api-error";
import { requestFile, requestJson, requestNoContent } from "./request-json";

function answer(init: {
  ok: boolean;
  status: number;
  body?: unknown;
  brokenJson?: boolean;
}): Response {
  return {
    ok: init.ok,
    status: init.status,
    json: init.brokenJson
      ? () => Promise.reject(new Error("not json"))
      : () => Promise.resolve(init.body),
  } as Response;
}

const fetchMock = jest.fn();
const responseSchema = z.object({ name: z.string() });

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("requestJson", () => {
  it("returns the body after checking it with the schema", async () => {
    fetchMock.mockResolvedValue(answer({ ok: true, status: 200, body: { name: "Dina" } }));

    await expect(requestJson({ path: "/api/x", responseSchema })).resolves.toEqual({
      name: "Dina",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/x",
      expect.objectContaining({ method: "GET", credentials: "same-origin", headers: {} }),
    );
  });

  it("sends the CSRF header and a JSON body on writes", async () => {
    fetchMock.mockResolvedValue(answer({ ok: true, status: 200, body: { name: "Dina" } }));

    await requestJson({ path: "/api/x", method: "POST", body: { a: 1 }, responseSchema });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/x",
      expect.objectContaining({
        method: "POST",
        body: '{"a":1}',
        headers: { "X-CSRF-Protection": "1", "Content-Type": "application/json" },
      }),
    );
  });

  it("turns the backend error shape into an ApiError", async () => {
    fetchMock.mockResolvedValue(
      answer({
        ok: false,
        status: 409,
        body: { error: { code: "RUN_FULL", message: "This run is full." } },
      }),
    );

    await expect(requestJson({ path: "/api/x", responseSchema })).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "RUN_FULL",
      message: "This run is full.",
    });
  });

  it("gives a plain error when the failure has no usual body", async () => {
    fetchMock.mockResolvedValue(answer({ ok: false, status: 502, brokenJson: true }));

    await expect(requestJson({ path: "/api/x", responseSchema })).rejects.toMatchObject({
      statusCode: 502,
      errorCode: "UNEXPECTED_RESPONSE",
    });
  });

  it("reports a network failure", async () => {
    fetchMock.mockRejectedValue(new TypeError("failed"));

    await expect(requestJson({ path: "/api/x", responseSchema })).rejects.toMatchObject({
      errorCode: "NETWORK_ERROR",
    });
  });

  it("rejects an answer that does not match the schema", async () => {
    fetchMock.mockResolvedValue(answer({ ok: true, status: 200, body: { name: 5 } }));

    const failure = requestJson({ path: "/api/x", responseSchema });
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ errorCode: "UNEXPECTED_RESPONSE" });
  });
});

describe("requestNoContent", () => {
  it("accepts an answer without a body", async () => {
    fetchMock.mockResolvedValue(answer({ ok: true, status: 204, brokenJson: true }));

    await expect(requestNoContent({ path: "/api/x", method: "DELETE" })).resolves.toBeUndefined();
  });
});

describe("requestFile", () => {
  it("returns the file and the name from the headers", async () => {
    const fileBlob = new Blob(["a,b"], { type: "text/csv" });
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "Content-Disposition": 'attachment; filename="run-2026-12-27.csv"' }),
      blob: () => Promise.resolve(fileBlob),
    } as Response);

    await expect(requestFile({ path: "/api/file" })).resolves.toEqual({
      fileBlob,
      fileName: "run-2026-12-27.csv",
    });
  });

  it("returns no name when the answer has none", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      blob: () => Promise.resolve(new Blob([])),
    } as Response);

    await expect(requestFile({ path: "/api/file" })).resolves.toEqual(
      expect.objectContaining({ fileName: null }),
    );
  });

  it("throws the server error", async () => {
    fetchMock.mockResolvedValue(
      answer({
        ok: false,
        status: 404,
        body: { error: { code: "RUN_NOT_FOUND", message: "This run does not exist." } },
      }),
    );

    await expect(requestFile({ path: "/api/file" })).rejects.toBeInstanceOf(ApiError);
  });
});
