import { render, screen } from "@testing-library/react";

import { Badge } from "./badge";

describe("Badge", () => {
  it("shows its text", () => {
    render(<Badge>Admin</Badge>);

    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("uses the chosen tone", () => {
    render(<Badge tone="warning">Careful</Badge>);

    expect(screen.getByText("Careful")).toHaveClass("text-warning");
  });
});
