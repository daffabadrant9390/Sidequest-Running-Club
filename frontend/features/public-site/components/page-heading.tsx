interface PageHeadingProps {
  /** The small label above the title, such as "Gallery". */
  label: string;
  title: string;
  summary?: string;
}

/** The title block at the top of an inner page. It holds the one h1 of the page. */
export function PageHeading({ label, title, summary }: PageHeadingProps) {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-5 pt-8 pb-6 sm:pt-14 sm:pb-8 md:px-10 md:pt-20">
      <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">/ {label}</p>
      <h1 className="mt-3 font-heading text-display break-words uppercase">{title}</h1>
      {summary ? (
        <p className="mt-3 max-w-xl text-base sm:text-lg text-muted-foreground">{summary}</p>
      ) : null}
    </div>
  );
}
