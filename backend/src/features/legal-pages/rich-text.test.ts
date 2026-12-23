import { buildSlugFromTitle, extractPlainText, sanitizeRichTextHtml } from './rich-text.js';

describe('sanitizeRichTextHtml', () => {
  it('keeps simple formatting', () => {
    expect(
      sanitizeRichTextHtml('<h2>Title</h2><p>Hello <strong>you</strong></p><ul><li>One</li></ul>'),
    ).toBe('<h2>Title</h2><p>Hello <strong>you</strong></p><ul><li>One</li></ul>');
  });

  it('removes scripts, event handlers, styles and images', () => {
    const cleaned = sanitizeRichTextHtml(
      '<p onclick="x()" style="color:red" class="a">Hi</p><script>alert(1)</script><img src="x" onerror="y()">',
    );
    expect(cleaned).toBe('<p>Hi</p>');
  });

  it('drops javascript links and opens real links safely in a new tab', () => {
    expect(sanitizeRichTextHtml('<a href="javascript:alert(1)">bad</a>')).toBe(
      '<a target="_blank" rel="noopener noreferrer">bad</a>',
    );
    expect(sanitizeRichTextHtml('<a href="https://example.com" onclick="x()">ok</a>')).toBe(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">ok</a>',
    );
  });
});

describe('extractPlainText', () => {
  it('returns only the readable text', () => {
    expect(extractPlainText('<p>Hello&nbsp;</p><br>')).toBe('Hello');
    expect(extractPlainText('<p> </p>')).toBe('');
  });
});

describe('buildSlugFromTitle', () => {
  it('makes a web-safe slug', () => {
    expect(buildSlugFromTitle('Data We Collect!')).toBe('data-we-collect');
    expect(buildSlugFromTitle('Café & Clubs')).toBe('cafe-clubs');
  });

  it('falls back when nothing is left', () => {
    expect(buildSlugFromTitle('???')).toBe('section');
  });

  it('cuts very long titles', () => {
    expect(buildSlugFromTitle('a'.repeat(100)).length).toBeLessThanOrEqual(60);
  });
});
