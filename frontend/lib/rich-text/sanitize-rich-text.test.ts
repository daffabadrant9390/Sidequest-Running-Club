import { sanitizeRichText } from "./sanitize-rich-text";

describe("sanitizeRichText", () => {
  it("keeps headings, lists and links", () => {
    const html =
      '<h2>Title</h2><ul><li><strong>One</strong></li></ul><a href="https://example.com" target="_blank" rel="noopener noreferrer">x</a>';
    expect(sanitizeRichText(html)).toBe(html);
  });

  it("removes scripts, handlers and unsafe links", () => {
    expect(sanitizeRichText('<p onclick="x()">Hi</p><script>alert(1)</script>')).toBe("<p>Hi</p>");
    expect(sanitizeRichText('<a href="javascript:alert(1)">bad</a>')).toBe("<a>bad</a>");
  });
});
