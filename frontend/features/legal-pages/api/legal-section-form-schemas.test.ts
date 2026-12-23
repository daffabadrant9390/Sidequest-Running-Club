import {
  legalPageDetailsFormSchema,
  legalSectionFormSchema,
  toLegalSectionFormValues,
} from "./legal-section-form-schemas";
import { buildLegalSection } from "../test-support/build-legal-page";

describe("legalSectionFormSchema", () => {
  it("accepts a section with text, and an empty slug", () => {
    expect(
      legalSectionFormSchema.safeParse({ title: "Cookies", slug: "", bodyHtml: "<p>Text</p>" })
        .success,
    ).toBe(true);
  });

  it("refuses an empty title, a bad slug and a body without text", () => {
    const result = legalSectionFormSchema.safeParse({
      title: " ",
      slug: "Bad Slug",
      bodyHtml: "<p>&nbsp;</p>",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      "title",
      "slug",
      "bodyHtml",
    ]);
  });
});

describe("toLegalSectionFormValues", () => {
  it("starts empty for a new section and copies an existing one", () => {
    expect(toLegalSectionFormValues()).toEqual({ title: "", slug: "", bodyHtml: "" });
    expect(toLegalSectionFormValues(buildLegalSection())).toEqual({
      title: "Data we collect",
      slug: "data-we-collect",
      bodyHtml: "<p>We collect your name.</p>",
    });
  });
});

describe("legalPageDetailsFormSchema", () => {
  it("needs a title", () => {
    expect(
      legalPageDetailsFormSchema.safeParse({ title: "", description: "", published: false })
        .success,
    ).toBe(false);
    expect(
      legalPageDetailsFormSchema.safeParse({ title: "A", description: "", published: false })
        .success,
    ).toBe(true);
  });
});
