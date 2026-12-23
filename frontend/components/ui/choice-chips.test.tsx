import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ChoiceChips } from "./choice-chips";

const OPTIONS = [
  { value: "5K", label: "5K" },
  { value: "10K", label: "10K" },
];

describe("ChoiceChips", () => {
  it("shows the options in a group named by the label and marks the chosen one", () => {
    render(
      <ChoiceChips label="Distance" options={OPTIONS} value="10K" onValueChange={jest.fn()} />,
    );

    expect(screen.getByRole("radiogroup", { name: "Distance" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "10K" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "5K" })).not.toBeChecked();
  });

  it("reports the option that is clicked", async () => {
    const onValueChange = jest.fn();
    render(
      <ChoiceChips label="Distance" options={OPTIONS} value="" onValueChange={onValueChange} />,
    );

    await userEvent.click(screen.getByRole("radio", { name: "5K" }));

    expect(onValueChange).toHaveBeenCalledWith("5K");
  });

  it("shows the error text and ties it to the group", () => {
    render(
      <ChoiceChips
        label="Distance"
        options={OPTIONS}
        value=""
        onValueChange={jest.fn()}
        errorMessage="Choose a distance."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Choose a distance.");
    expect(screen.getByRole("radiogroup")).toHaveAccessibleDescription("Choose a distance.");
  });
});
