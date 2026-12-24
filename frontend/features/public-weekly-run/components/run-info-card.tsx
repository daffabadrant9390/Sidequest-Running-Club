import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { Button } from "@/components/ui/button";
import { formatRunDate } from "@/lib/format-run-date";

import { MeetingPointMap } from "./meeting-point-map";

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
      <MeetingPointMap
        meetingPointName={run.meetingPointName}
        meetingPointUrl={run.meetingPointUrl}
      />
      {run.routeUrl ? (
        <Button variant="secondary" renderAsChild className="min-h-12 w-full">
          <a href={run.routeUrl} target="_blank" rel="noopener noreferrer">
            See the route
          </a>
        </Button>
      ) : null}
    </div>
  );
}
