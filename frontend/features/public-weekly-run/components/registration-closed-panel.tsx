import type { Run } from "@/features/weekly-runs/api/run-schemas";

import { FollowLinks } from "./follow-links";

type ClosedRegistrationState = Exclude<Run["registrationState"], "open">;

function getClosedContent(run: Run, state: ClosedRegistrationState) {
  switch (state) {
    case "full":
      return {
        badge: `Full · ${run.registeredCount} / ${run.capacity ?? run.registeredCount}`,
        text: `All ${run.capacity ?? run.registeredCount} spots for this run are taken. We would love to see you next week.`,
      };
    case "started":
      return {
        badge: "Run has started",
        text: "This run has already started, so the form is closed. Catch the next one.",
      };
    case "closed-by-admin":
      return {
        badge: "Closed",
        text: "Registration for this run is closed. Catch the next one.",
      };
  }
}

/** Shown instead of the form when nobody can register any more: full, started or closed. */
export function RegistrationClosedPanel({ run }: { run: Run }) {
  const state: ClosedRegistrationState =
    run.registrationState === "open" ? "closed-by-admin" : run.registrationState;
  const { badge, text } = getClosedContent(run, state);

  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <span className="inline-flex min-h-9 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background">
        {badge}
      </span>
      <p className="font-heading text-3xl sm:text-4xl uppercase">Registration closed</p>
      <p className="mb-3 max-w-sm text-muted-foreground">{text}</p>
      <FollowLinks />
      <p className="text-sm text-muted-foreground">The next run is announced there first.</p>
    </div>
  );
}
