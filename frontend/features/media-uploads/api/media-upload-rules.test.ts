import { buildAcceptedContentTypes, checkMediaFile, isVideoPurpose } from "./media-upload-rules";

const heroFields = { imagePurpose: "hero-slide-image", videoPurpose: "hero-slide-video" } as const;

function buildFile(type: string, sizeInBytes: number): File {
  const file = new File(["x"], "file", { type });
  Object.defineProperty(file, "size", { value: sizeInBytes });
  return file;
}

describe("checkMediaFile", () => {
  it("picks the picture or the video purpose from the file type", () => {
    expect(checkMediaFile(buildFile("image/webp", 1000), heroFields)).toEqual({
      isUsable: true,
      purpose: "hero-slide-image",
    });
    expect(checkMediaFile(buildFile("video/mp4", 1000), heroFields)).toEqual({
      isUsable: true,
      purpose: "hero-slide-video",
    });
  });

  it("refuses a video where only pictures are accepted", () => {
    const result = checkMediaFile(buildFile("video/mp4", 1000), { imagePurpose: "gallery-photo" });
    expect(result).toEqual({ isUsable: false, problem: "Use a JPG, PNG or WebP picture." });
  });

  it("explains which files work when the type is wrong", () => {
    expect(checkMediaFile(buildFile("image/heic", 1000), heroFields)).toEqual({
      isUsable: false,
      problem: "Use a JPG, PNG or WebP picture, or an MP4 or MOV video.",
    });
  });

  it("refuses empty and too large files", () => {
    expect(checkMediaFile(buildFile("image/png", 0), heroFields)).toMatchObject({
      isUsable: false,
    });
    const tooLarge = checkMediaFile(buildFile("video/mp4", 51 * 1024 * 1024), heroFields);
    expect(tooLarge).toEqual({
      isUsable: false,
      problem: "The file is larger than 50 MB. Choose a smaller one.",
    });
  });

  it("lists the accepted content types and tells videos from pictures", () => {
    expect(buildAcceptedContentTypes(heroFields)).toContain("video/quicktime");
    expect(buildAcceptedContentTypes({ imagePurpose: "gallery-photo" })).not.toContain("video/mp4");
    expect(isVideoPurpose("gallery-video")).toBe(true);
    expect(isVideoPurpose("gallery-photo")).toBe(false);
  });
});
