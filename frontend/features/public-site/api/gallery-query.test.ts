import { buildGalleryPath, parseGalleryQuery } from "./gallery-query";

describe("parseGalleryQuery", () => {
  it("reads the tag and the page", () => {
    expect(parseGalleryQuery({ tag: " Long Run ", page: "3" })).toEqual({
      tag: "Long Run",
      page: 3,
    });
  });

  it("uses the first value when a parameter is repeated", () => {
    expect(parseGalleryQuery({ tag: ["Shoot", "Event"], page: ["2", "5"] })).toEqual({
      tag: "Shoot",
      page: 2,
    });
  });

  it("falls back to all tags and the first page for missing or wrong values", () => {
    expect(parseGalleryQuery({})).toEqual({ tag: "", page: 1 });
    expect(parseGalleryQuery({ page: "abc" })).toEqual({ tag: "", page: 1 });
    expect(parseGalleryQuery({ page: "0" })).toEqual({ tag: "", page: 1 });
    expect(parseGalleryQuery({ page: "-4" })).toEqual({ tag: "", page: 1 });
  });

  it("cuts a tag that is longer than any tag can be", () => {
    expect(parseGalleryQuery({ tag: "x".repeat(80) }).tag).toHaveLength(30);
  });
});

describe("buildGalleryPath", () => {
  it("leaves out what is not needed", () => {
    expect(buildGalleryPath({ tag: "", page: 1 })).toBe("/gallery");
    expect(buildGalleryPath({ tag: "Long Run", page: 1 })).toBe("/gallery?tag=Long+Run");
    expect(buildGalleryPath({ tag: "", page: 2 })).toBe("/gallery?page=2");
    expect(buildGalleryPath({ tag: "Event", page: 3 })).toBe("/gallery?tag=Event&page=3");
  });
});
