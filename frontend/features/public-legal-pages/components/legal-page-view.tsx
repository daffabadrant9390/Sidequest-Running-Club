import { sanitizeRichText } from "@/lib/rich-text/sanitize-rich-text";

import type { LegalPageWithSections } from "@/features/legal-pages/api/legal-page-schemas";

interface LegalPageViewProps {
  legalPage: LegalPageWithSections;
}

function formatLastUpdated(isoTimestamp: string | null): string | null {
  if (isoTimestamp === null) {
    return null;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(isoTimestamp));
}

/** A published legal page: title block, a table of contents and the numbered sections. */
export function LegalPageView({ legalPage }: LegalPageViewProps) {
  const { page, sections } = legalPage;
  const lastUpdated = formatLastUpdated(page.updatedAt);

  return (
    <>
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-5 pt-8 pb-6 sm:pt-14 sm:pb-8 md:px-10 md:pt-20">
        <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">/ Legal</p>
        <h1 className="mt-3 font-heading text-display break-words uppercase">{page.title}</h1>
        {page.description ? (
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-muted-foreground">
            {page.description}
          </p>
        ) : null}
        {lastUpdated ? (
          <p className="mt-4 inline-flex rounded-full bg-soft-surface px-4 py-1.5 text-sm font-semibold">
            Last updated: {lastUpdated}
          </p>
        ) : null}
      </div>

      <div className="mx-auto grid w-full max-w-[1240px] items-start gap-8 px-4 sm:px-5 pb-14 sm:pb-24 md:px-10 lg:grid-cols-[280px_1fr] lg:gap-14">
        <nav
          aria-label="Contents"
          className="rounded-(--radius-card) border border-border bg-card p-5 lg:sticky lg:top-24"
        >
          <p className="text-[13px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Contents
          </p>
          <ol className="mt-3 flex flex-col gap-1">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.slug}`}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[15px] hover:bg-soft-surface"
                >
                  <span className="w-6 shrink-0 font-semibold text-accent">{index + 1}.</span>
                  <span>{section.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex flex-col gap-6">
          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.slug}
              className="scroll-mt-24 rounded-(--radius-card) border border-border bg-card p-5 sm:p-6 md:p-8"
            >
              <h2 className="font-heading text-xl uppercase sm:text-2xl md:text-3xl">
                <span className="mr-3 text-accent">{index + 1}.</span>
                {section.title}
              </h2>
              <div
                className="rich-text mt-4"
                dangerouslySetInnerHTML={{ __html: sanitizeRichText(section.bodyHtml) }}
              />
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
