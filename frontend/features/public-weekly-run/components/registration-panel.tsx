"use client";

import { useState } from "react";

import type { Run } from "@/features/weekly-runs/api/run-schemas";

import { RegistrationClosedPanel } from "./registration-closed-panel";
import { RegistrationForm } from "./registration-form";
import { RegistrationSuccess } from "./registration-success";

interface Submission {
  fullName: string;
  wasAlreadyRegistered: boolean;
}

function describeSpots(run: Run): string {
  if (run.spotsLeft === null) {
    return "Free. No membership needed.";
  }
  const spotWord = run.spotsLeft === 1 ? "spot" : "spots";
  return `${run.spotsLeft} ${spotWord} left. Free. No membership needed.`;
}

/**
 * The card on the right of the Weekly Run page. It shows the form while people can register, the
 * closed panel when they cannot, and a thank-you once someone has registered. The thank-you stays
 * even if that last registration filled the run.
 */
export function RegistrationPanel({ run }: { run: Run }) {
  const [submission, setSubmission] = useState<Submission | null>(null);

  return (
    <section
      id="join"
      aria-label="Registration for this run"
      className="scroll-mt-6 rounded-(--radius-card) border border-border bg-card p-5 sm:p-6 md:p-8"
    >
      {submission ? (
        <RegistrationSuccess
          fullName={submission.fullName}
          wasAlreadyRegistered={submission.wasAlreadyRegistered}
          onRegisterAnother={() => setSubmission(null)}
        />
      ) : run.registrationState === "open" ? (
        <>
          <h2 className="font-heading text-2xl sm:text-3xl uppercase">Join this run</h2>
          <p className="mt-1 mb-6 text-muted-foreground">{describeSpots(run)}</p>
          <RegistrationForm run={run} onRegistered={setSubmission} />
        </>
      ) : (
        <RegistrationClosedPanel run={run} />
      )}
    </section>
  );
}
