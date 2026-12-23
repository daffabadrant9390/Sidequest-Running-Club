import { render, screen } from "@testing-library/react";

import { WeeklyRunSkeleton } from "./weekly-run-skeleton";

describe("WeeklyRunSkeleton", () => {
  it("tells assistive technology that the run is loading", () => {
    render(<WeeklyRunSkeleton />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading this week's run");
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
  });
});
