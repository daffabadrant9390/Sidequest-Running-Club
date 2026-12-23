import { render, screen } from "@testing-library/react";

import { buildRun } from "../test-support/build-run";
import { RunStatusBadges } from "./run-status-badges";

describe("RunStatusBadges", () => {
  it("shows a published run that is open for registration", () => {
    render(<RunStatusBadges run={buildRun()} />);

    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.getByText("Registration open")).toBeInTheDocument();
    expect(screen.queryByText("Special")).not.toBeInTheDocument();
  });

  it.each([
    ["full", "Full"],
    ["started", "Started"],
    ["closed-by-admin", "Registration closed"],
  ] as const)("shows the %s state", (registrationState, label) => {
    render(<RunStatusBadges run={buildRun({ registrationState })} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("shows no registration state for a draft or an archived run", () => {
    const { rerender } = render(<RunStatusBadges run={buildRun({ status: "draft" })} />);
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.queryByText("Registration open")).not.toBeInTheDocument();

    rerender(<RunStatusBadges run={buildRun({ status: "archived" })} />);
    expect(screen.getByText("Archived")).toBeInTheDocument();
  });

  it("marks special runs", () => {
    render(<RunStatusBadges run={buildRun({ kind: "special" })} />);

    expect(screen.getByText("Special")).toBeInTheDocument();
  });
});
