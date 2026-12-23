import { Badge } from "@/components/ui/badge";

import type { Run } from "../api/run-schemas";

const REGISTRATION_STATE_LABELS = {
  open: { label: "Registration open", tone: "success" },
  started: { label: "Started", tone: "neutral" },
  full: { label: "Full", tone: "warning" },
  "closed-by-admin": { label: "Registration closed", tone: "warning" },
} as const;

/** Kind, publication status and (for published runs) the state of registration. */
export function RunStatusBadges({ run }: { run: Run }) {
  const registrationState = REGISTRATION_STATE_LABELS[run.registrationState];
  return (
    <>
      {run.kind === "special" ? <Badge tone="accent">Special</Badge> : null}
      <Badge tone={run.status === "published" ? "success" : "neutral"}>
        {run.status === "published" ? "Published" : run.status === "draft" ? "Draft" : "Archived"}
      </Badge>
      {run.status === "published" ? (
        <Badge tone={registrationState.tone}>{registrationState.label}</Badge>
      ) : null}
    </>
  );
}
