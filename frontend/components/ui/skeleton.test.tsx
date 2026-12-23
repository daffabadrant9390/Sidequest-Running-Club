import { render, screen } from "@testing-library/react";

import { LoadingRegion, Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("is hidden from assistive technology and shimmers", () => {
    const { container } = render(<Skeleton className="h-4 w-20" />);

    const block = container.firstElementChild;
    expect(block).toHaveAttribute("aria-hidden", "true");
    expect(block).toHaveClass("skeleton", "h-4", "w-20");
  });
});

describe("LoadingRegion", () => {
  it("announces one busy status message", () => {
    render(
      <LoadingRegion label="Loading the runs…">
        <Skeleton />
      </LoadingRegion>,
    );

    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).toHaveTextContent("Loading the runs…");
  });
});
