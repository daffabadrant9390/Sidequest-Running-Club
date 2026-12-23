import { render, screen } from "@testing-library/react";

import { TextareaField } from "./textarea-field";

describe("TextareaField", () => {
  it("connects the label, the hint and the error to the field", () => {
    render(<TextareaField label="Description" hint="Keep it short." errorMessage="Too long." />);

    const field = screen.getByLabelText("Description");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Keep it short. Too long.");
    expect(screen.getByRole("alert")).toHaveTextContent("Too long.");
  });

  it("has no hint or error text when there is none", () => {
    render(<TextareaField label="Description" />);

    expect(screen.getByLabelText("Description")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
