import { render, screen } from "@testing-library/react";

import { buildRun } from "@/features/weekly-runs/test-support/build-run";

import { RunInfoCard } from "./run-info-card";

describe("RunInfoCard", () => {
  it("shows when, where and what", () => {
    render(<RunInfoCard run={buildRun()} />);

    expect(screen.getByText("Sun, 27 Dec 2026")).toBeInTheDocument();
    expect(screen.getByText("06:00")).toBeInTheDocument();
    expect(screen.getByText("5K / 10K")).toBeInTheDocument();
    expect(screen.getByText("Easy, Moderate")).toBeInTheDocument();
    expect(screen.getByText("Gelora Bung Karno, Gate 5")).toBeInTheDocument();
    expect(screen.getByText("Easy pace. Coffee afterwards.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Open the titik kumpul in Google Maps/ }),
    ).toHaveAttribute("href", "https://maps.example.test/gbk");
    expect(screen.getByTitle("Map of Gelora Bung Karno, Gate 5")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "See the route" })).not.toBeInTheDocument();
  });

  it("links to the route when there is one", () => {
    render(<RunInfoCard run={buildRun({ routeUrl: "https://strava.example.test/route" })} />);

    expect(screen.getByRole("link", { name: "See the route" })).toHaveAttribute(
      "href",
      "https://strava.example.test/route",
    );
  });

  it("leaves out what the run does not have", () => {
    render(
      <RunInfoCard
        run={buildRun({
          distanceOptions: [],
          paceGroups: [],
          description: null,
          meetingPointUrl: null,
        })}
      />,
    );

    expect(screen.queryByText("Distance")).not.toBeInTheDocument();
    expect(screen.queryByText("Pace")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "See the route" })).not.toBeInTheDocument();
    // The map is made from the name, and the button searches for it.
    expect(screen.getByRole("link", { name: /Google Maps/ })).toHaveAttribute(
      "href",
      expect.stringContaining("/maps/search/"),
    );
  });
});
