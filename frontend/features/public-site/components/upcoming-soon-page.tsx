import Link from "next/link";

import { Button } from "@/components/ui/button";

interface UpcomingSoonPageProps {
  label: string;
  title: string;
  /** What is planned, in one or two sentences. */
  description: string;
}

/** A page for something the club has planned but not started, such as Membership or Partners. */
export function UpcomingSoonPage({ label, title, description }: UpcomingSoonPageProps) {
  return (
    <section className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col items-start justify-center gap-5 px-4 sm:px-5 py-20 md:px-10 md:py-32">
      <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">/ {label}</p>
      <h1 className="font-heading text-display break-words uppercase">{title}</h1>
      <p className="inline-flex rounded-full bg-soft-surface px-4 py-1.5 text-sm font-semibold">
        Upcoming soon
      </p>
      <p className="max-w-xl text-base sm:text-lg text-muted-foreground">{description}</p>
      <Button renderAsChild>
        <Link href="/">Back to home</Link>
      </Button>
    </section>
  );
}
