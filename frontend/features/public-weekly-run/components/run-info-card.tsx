import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { formatRunDate } from "@/lib/format-run-date";

function InfoItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-base sm:text-lg font-bold break-words">{children}</dd>
    </div>
  );
}

const linkStyles =
  "cursor-pointer text-[15px] font-semibold text-accent underline underline-offset-4";

/** What, when and where: the facts people need before they decide to come. */
export function RunInfoCard({ run }: { run: Run }) {
  return (
    <div className="flex flex-col gap-5 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5">
      <dl className="grid grid-cols-2 gap-4">
        <InfoItem label="Date">{formatRunDate(run.runDate)}</InfoItem>
        <InfoItem label="Kumpul">{run.kumpulTime}</InfoItem>
        {run.distanceOptions.length > 0 ? (
          <InfoItem label="Distance">{run.distanceOptions.join(" / ")}</InfoItem>
        ) : null}
        {run.paceGroups.length > 0 ? (
          <InfoItem label="Pace">{run.paceGroups.join(", ")}</InfoItem>
        ) : null}
        <div className="col-span-2">
          <InfoItem label="Titik kumpul (start and finish)">{run.meetingPointName}</InfoItem>
        </div>
      </dl>
      {run.description ? (
        <p className="whitespace-pre-line text-muted-foreground">{run.description}</p>
      ) : null}
      {run.meetingPointUrl || run.routeUrl ? (
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {run.meetingPointUrl ? (
            <a
              href={run.meetingPointUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={linkStyles}
            >
              Open the titik kumpul in maps
            </a>
          ) : null}
          {run.routeUrl ? (
            <a href={run.routeUrl} target="_blank" rel="noopener noreferrer" className={linkStyles}>
              See the route
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
