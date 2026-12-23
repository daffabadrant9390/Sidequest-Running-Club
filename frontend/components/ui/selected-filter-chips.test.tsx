import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SelectedFilterChips } from "./selected-filter-chips";

describe("SelectedFilterChips", () => {
  it("shows nothing without chips", () => {
    render(<SelectedFilterChips chips={[]} />);

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows each chip and removes the one whose button is pressed", async () => {
    const removeTag = jest.fn();
    const removeVisibility = jest.fn();
    render(
      <SelectedFilterChips
        chips={[
          { id: "tag", label: "Tag: Shoot", onRemove: removeTag },
          { id: "visibility", label: "Visibility: Hidden", onRemove: removeVisibility },
        ]}
      />,
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Remove filter Tag: Shoot" }));

    expect(removeTag).toHaveBeenCalledTimes(1);
    expect(removeVisibility).not.toHaveBeenCalled();
  });
});
