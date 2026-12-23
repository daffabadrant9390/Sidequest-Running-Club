import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PaginationControls } from "./pagination-controls";

describe("PaginationControls", () => {
  it("shows nothing when there is only one page", () => {
    render(<PaginationControls page={1} totalPages={1} onPageChange={jest.fn()} />);

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("moves to the next and the previous page", async () => {
    const onPageChange = jest.fn();
    render(<PaginationControls page={2} totalPages={3} onPageChange={onPageChange} />);

    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous" }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 3);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 1);
  });

  it("disables Previous on the first page and Next on the last", () => {
    const { rerender } = render(
      <PaginationControls page={1} totalPages={2} onPageChange={jest.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    rerender(<PaginationControls page={2} totalPages={2} onPageChange={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });
});
