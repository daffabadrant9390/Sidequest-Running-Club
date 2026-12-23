import { z } from "zod";

import { ApiError } from "./api-error";
import { fetchPublicJson } from "./fetch-public-json";

const responseSchema = z.object({ name: z.string() });
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
  delete process.env.BACKEND_URL;
});

function answer(body: unknown, status = 200) {
  fetchMock.mockResolvedValue({ ok: status < 400, status, json: async () => body });
}

describe("fetchPublicJson", () => {
  it("reads from the local backend when no address is set", async () => {
    answer({ name: "Sidequest" });

    await expect(fetchPublicJson({ path: "/api/public/x", responseSchema })).resolves.toEqual({
      name: "Sidequest",
    });
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:4000/api/public/x", {
      headers: { Accept: "application/json" },
    });
  });

  it("uses the backend address from the environment without a trailing slash", async () => {
    process.env.BACKEND_URL = "https://api.example.test/";
    answer({ name: "Sidequest" });

    await fetchPublicJson({ path: "/api/public/x", responseSchema });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example.test/api/public/x");
  });

  it("throws an ApiError when the backend refuses", async () => {
    answer({}, 500);

    await expect(fetchPublicJson({ path: "/api/public/x", responseSchema })).rejects.toMatchObject({
      statusCode: 500,
      errorCode: "UPSTREAM_ERROR",
    });
  });

  it("throws when the answer does not match the schema", async () => {
    answer({ wrong: true });

    const failure = fetchPublicJson({ path: "/api/public/x", responseSchema });
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ errorCode: "UNEXPECTED_RESPONSE" });
  });

  it("throws when the answer is not JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError("bad json");
      },
    });

    await expect(fetchPublicJson({ path: "/api/public/x", responseSchema })).rejects.toMatchObject({
      errorCode: "UNEXPECTED_RESPONSE",
    });
  });
});
