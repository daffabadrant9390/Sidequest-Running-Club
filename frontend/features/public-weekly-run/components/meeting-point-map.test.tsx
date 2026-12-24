import { render, screen } from "@testing-library/react";

import { MeetingPointMap } from "./meeting-point-map";

describe("MeetingPointMap", () => {
  it("shows a map of the meeting point and a button that opens it in a new tab", () => {
    render(
      <MeetingPointMap
        meetingPointName="Gudda Coffee"
        meetingPointUrl="https://www.google.com/maps/@-6.2,106.8,17z"
      />,
    );

    expect(screen.getByTitle("Map of Gudda Coffee")).toHaveAttribute(
      "src",
      "https://www.google.com/maps?q=-6.2%2C106.8&z=16&output=embed",
    );
    const button = screen.getByRole("link", { name: /Open the titik kumpul in Google Maps/ });
    expect(button).toHaveAttribute("href", "https://www.google.com/maps/@-6.2,106.8,17z");
    expect(button).toHaveAttribute("target", "_blank");
    expect(button).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });
});
