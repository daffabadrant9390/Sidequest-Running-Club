import { Eye } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { formatRunDate } from "@/lib/format-run-date";

import type { Run } from "../api/run-schemas";
import { RunArchiveButton } from "./run-archive-button";
import { RunStatusBadges } from "./run-status-badges";

/**
 * One run in the list: what it is and how many people joined. Only the two most common actions are
 * here, opening the run and archiving it. Publishing, copying and the rest are on its detail page.
 */
export function RunListItem({ run }: { run: Run }) {
  const registeredText =
    run.capacity === null
      ? `${run.registeredCount} registered`
      : `${run.registeredCount} of ${run.capacity} registered`;

  return (
    <li className="flex flex-col gap-4 rounded-(--radius-card) border border-border bg-card p-4 md:flex-row md:items-start">
      {run.banner ? (
        <ImageWithPlaceholder
          src={run.banner.publicUrl}
          alt=""
          width={160}
          height={90}
          className="aspect-video w-full rounded-(--radius-input) object-cover md:aspect-auto md:min-h-[90px] md:w-40 md:shrink-0 md:self-stretch"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold break-words">{run.title}</h2>
            <RunStatusBadges run={run} />
          </div>
          <p className="text-sm text-muted-foreground">
            {formatRunDate(run.runDate)} · gather {run.kumpulTime} · {run.meetingPointName}
          </p>
          <p className="text-sm text-muted-foreground">{registeredText}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            renderAsChild
            variant="info"
            size="small"
            aria-label={`See details of ${run.title}`}
          >
            <Link href={`/admin/runs/${run.id}`}>
              <Eye aria-hidden="true" className="size-4" />
              See details
            </Link>
          </Button>
          <RunArchiveButton run={run} />
        </div>
      </div>
    </li>
  );
}
