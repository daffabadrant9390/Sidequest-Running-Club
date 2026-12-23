import { MAX_IMAGE_SIZE_IN_BYTES, validateImageFile } from "./image-upload-rules";

function fileOf(type: string, size: number): File {
  const file = new File(["x"], "image", { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("validateImageFile", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("accepts %s", (type) => {
    expect(validateImageFile(fileOf(type, 1000))).toBeNull();
  });

  it("accepts a file of exactly 10 MB", () => {
    expect(validateImageFile(fileOf("image/png", MAX_IMAGE_SIZE_IN_BYTES))).toBeNull();
  });

  it("rejects other kinds of file", () => {
    for (const type of ["image/heic", "image/gif", "application/pdf", ""]) {
      expect(validateImageFile(fileOf(type, 1000))).toBe("Use a JPG, PNG or WebP image.");
    }
  });

  it("rejects an empty file and a file over 10 MB", () => {
    expect(validateImageFile(fileOf("image/png", 0))).toMatch(/empty/);
    expect(validateImageFile(fileOf("image/png", MAX_IMAGE_SIZE_IN_BYTES + 1))).toMatch(/10 MB/);
  });
});
