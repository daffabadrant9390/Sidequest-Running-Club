import { Construction } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

interface LegalPageMaintenanceProps {
  title: string;
}

/** Shown when a legal page has not been published yet, so visitors never see an empty page. */
export function LegalPageMaintenance({ title }: LegalPageMaintenanceProps) {
  return (
    <section className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col items-start justify-center gap-5 px-4 sm:px-5 py-20 md:px-10 md:py-32">
      <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">/ Legal</p>
      <h1 className="font-heading text-display break-words uppercase">{title}</h1>
      <p className="inline-flex items-center gap-2 rounded-full bg-soft-surface px-4 py-1.5 text-sm font-semibold">
        <Construction aria-hidden="true" className="size-4" />
        Under maintenance
      </p>
      <p className="max-w-xl text-base sm:text-lg text-muted-foreground">
        We are still writing this page. The content will be ready soon, so please check back in a
        little while. If you have a question in the meantime, you are welcome to contact us.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button renderAsChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button variant="ghost" renderAsChild>
          <Link href="/contact">Contact us</Link>
        </Button>
      </div>
    </section>
  );
}
