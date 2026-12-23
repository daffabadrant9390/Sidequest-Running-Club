import { ApiError } from "@/lib/api/api-error";
import { requestJson } from "@/lib/api/request-json";

import { uploadImage } from "./media-upload-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const fetchMock = jest.fn();
const file = new File(["image"], "banner.png", { type: "image/png" });

const createdUpload = {
  mediaAsset: { id: "asset-1", status: "pending-upload", publicUrl: null },
  upload: {
    url: "https://storage.example.test/put-here",
    method: "PUT" as const,
    headers: { "Content-Type": "image/png" },
    expiresInSeconds: 300,
  },
};

beforeEach(() => {
  jest.resetAllMocks();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("uploadImage", () => {
  it("asks for an address, sends the file to storage and confirms it", async () => {
    requestJsonMock.mockResolvedValueOnce(createdUpload).mockResolvedValueOnce({
      mediaAsset: {
        id: "asset-1",
        status: "ready",
        publicUrl: "https://media.example.test/a.webp",
      },
    });
    fetchMock.mockResolvedValue({ ok: true, status: 200 });

    await expect(
      uploadImage({ purpose: "weekly-run-banner", file, runDate: "2026-12-27" }),
    ).resolves.toEqual({
      mediaAssetId: "asset-1",
      publicUrl: "https://media.example.test/a.webp",
    });

    expect(requestJsonMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        path: "/api/media-assets/uploads",
        method: "POST",
        body: {
          purpose: "weekly-run-banner",
          originalFileName: "banner.png",
          contentType: "image/png",
          sizeInBytes: file.size,
          runDate: "2026-12-27",
        },
      }),
    );
    expect(fetchMock).toHaveBeenCalledWith("https://storage.example.test/put-here", {
      method: "PUT",
      headers: { "Content-Type": "image/png" },
      body: file,
    });
    expect(requestJsonMock.mock.calls[1]?.[0]).toEqual(
      expect.objectContaining({
        path: "/api/media-assets/asset-1/complete-upload",
        method: "POST",
      }),
    );
  });

  it("explains a network failure while sending the file", async () => {
    requestJsonMock.mockResolvedValueOnce(createdUpload);
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(
      uploadImage({ purpose: "weekly-run-banner", file, runDate: "2026-12-27" }),
    ).rejects.toMatchObject({
      errorCode: "UPLOAD_FAILED",
      message: expect.stringContaining("could not be sent") as unknown,
    });
    expect(requestJsonMock).toHaveBeenCalledTimes(1);
  });

  it("explains a refusal from storage", async () => {
    requestJsonMock.mockResolvedValueOnce(createdUpload);
    fetchMock.mockResolvedValue({ ok: false, status: 403 });

    const rejection = uploadImage({ purpose: "weekly-run-banner", file, runDate: "2026-12-27" });

    await expect(rejection).rejects.toBeInstanceOf(ApiError);
    await expect(rejection).rejects.toMatchObject({ statusCode: 403, errorCode: "UPLOAD_FAILED" });
  });

  it("fails when the backend has no public address yet", async () => {
    requestJsonMock.mockResolvedValueOnce(createdUpload).mockResolvedValueOnce({
      mediaAsset: { id: "asset-1", status: "processing", publicUrl: null },
    });
    fetchMock.mockResolvedValue({ ok: true, status: 200 });

    await expect(
      uploadImage({ purpose: "weekly-run-map", file, runDate: "2026-12-27" }),
    ).rejects.toMatchObject({
      errorCode: "UPLOAD_NOT_READY",
    });
  });
});
