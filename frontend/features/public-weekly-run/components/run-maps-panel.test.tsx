import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { buildRun } from "@/features/weekly-runs/test-support/build-run";

import { RunMapsPanel } from "./run-maps-panel";

const MEETING_MAP = {
  mediaAssetId: "a1b2c3d4-0000-4000-8000-000000000002",
  publicUrl: "https://media.example.test/meeting.webp",
  widthInPixels: 1200,
  heightInPixels: 800,
};
const ROUTE_MAP = {
  mediaAssetId: "a1b2c3d4-0000-4000-8000-000000000003",
  publicUrl: "https://media.example.test/route.webp",
  widthInPixels: null,
  heightInPixels: null,
};

describe("RunMapsPanel", () => {
  it("shows nothing when the run has no maps", () => {
    const { container } = render(<RunMapsPanel run={buildRun()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows a single map without tabs", () => {
    render(<RunMapsPanel run={buildRun({ meetingMap: MEETING_MAP })} />);

    expect(screen.getByRole("img", { name: "Map of the meeting point" })).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Titik kumpul" })).toBeInTheDocument();
  });

  it("switches between the titik kumpul and the route", async () => {
    render(<RunMapsPanel run={buildRun({ meetingMap: MEETING_MAP, routeMap: ROUTE_MAP })} />);

    expect(screen.getByRole("img", { name: "Map of the meeting point" })).toHaveAttribute(
      "src",
      "https://media.example.test/meeting.webp",
    );

    await userEvent.click(screen.getByRole("tab", { name: "Route map" }));

    expect(screen.getByRole("img", { name: "Map of the route" })).toHaveAttribute(
      "src",
      "https://media.example.test/route.webp",
    );
  });
});
