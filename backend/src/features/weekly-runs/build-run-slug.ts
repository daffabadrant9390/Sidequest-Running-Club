/** Turns "Sunday Long Run!" and 2026-12-27 into "sunday-long-run-2026-12-27". */
export function buildRunSlugBase(title: string, runDate: string): string {
  const titlePart = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

  return titlePart ? `${titlePart}-${runDate}` : `run-${runDate}`;
}
