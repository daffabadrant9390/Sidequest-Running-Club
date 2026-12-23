import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { TextField } from "./text-field";

describe("TextField", () => {
  it("connects the label, the hint and the error to the input", () => {
    render(
      <TextField label="Email" hint="Use your work email." errorMessage="Enter a valid email." />,
    );

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use your work email. Enter a valid email.");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email.");
  });

  it("shows no error text when everything is fine", () => {
    render(<TextField label="Name" />);

    expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("has no show button on a normal text input", () => {
    render(<TextField label="Name" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("hides the typed password by default and shows it when the eye button is pressed", async () => {
    const user = userEvent.setup();
    render(<TextField label="Password" type="password" />);

    const input = screen.getByLabelText("Password", { selector: "input" });
    expect(input).toHaveAttribute("type", "password");

    const showButton = screen.getByRole("button", { name: "Show Password" });
    expect(showButton).toHaveAttribute("aria-pressed", "false");
    await user.click(showButton);

    expect(input).toHaveAttribute("type", "text");
    const hideButton = screen.getByRole("button", { name: "Hide Password" });
    expect(hideButton).toHaveAttribute("aria-pressed", "true");

    await user.click(hideButton);
    expect(input).toHaveAttribute("type", "password");
  });

  it("keeps the typed text when the password is shown or hidden", async () => {
    const user = userEvent.setup();
    render(<TextField label="Password" type="password" />);

    const input = screen.getByLabelText("Password", { selector: "input" });
    await user.type(input, "correct-horse");
    await user.click(screen.getByRole("button", { name: "Show Password" }));

    expect(input).toHaveValue("correct-horse");
  });
});
