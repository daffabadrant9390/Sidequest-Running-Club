import { buildRunSlugBase } from './build-run-slug.js';

describe('buildRunSlugBase', () => {
  it('joins the title and the date', () => {
    expect(buildRunSlugBase('Sunday Long Run!', '2026-12-27')).toBe('sunday-long-run-2026-12-27');
  });

  it('drops accents', () => {
    expect(buildRunSlugBase('Café Run', '2026-12-27')).toBe('cafe-run-2026-12-27');
  });

  it('falls back to the date when the title has no usable letters', () => {
    expect(buildRunSlugBase('!!!', '2026-12-27')).toBe('run-2026-12-27');
  });

  it('keeps long titles short', () => {
    const slug = buildRunSlugBase('a'.repeat(200), '2026-12-27');
    expect(slug.length).toBeLessThanOrEqual(71);
  });
});
