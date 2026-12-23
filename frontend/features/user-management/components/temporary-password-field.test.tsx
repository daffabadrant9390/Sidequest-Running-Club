import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { TemporaryPasswordField } from "./temporary-password-field";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
});

describe("TemporaryPasswordField", () => {
  it("shows the password as plain text with a hint for the admin", () => {
    render(<TemporaryPasswordField currentValue="Lari-pagi-2026" onGenerate={jest.fn()} />);

    const field = screen.getByLabelText("Temporary password");
    expect(field).toHaveAttribute("type", "text");
    expect(field).toHaveAccessibleDescription(/Share it with them by hand/);
  });

  it("hands a generated password to the form", async () => {
    const onGenerate = jest.fn();
    render(<TemporaryPasswordField currentValue="" onGenerate={onGenerate} />);

    await userEvent.click(screen.getByRole("button", { name: "Generate" }));

    expect(onGenerate).toHaveBeenCalledWith(expect.stringMatching(/^[A-Za-z0-9]{16}$/));
  });

  it("copies the password and says so", async () => {
    const user = userEvent.setup();
    render(<TemporaryPasswordField currentValue="Lari-pagi-2026" onGenerate={jest.fn()} />);

    await user.click(screen.getByRole("button", { name: "Copy" }));

    await expect(navigator.clipboard.readText()).resolves.toBe("Lari-pagi-2026");
    expect(toast.success).toHaveBeenCalledWith("Password copied.");
  });

  it("asks for a password first when there is nothing to copy", async () => {
    render(<TemporaryPasswordField currentValue="" onGenerate={jest.fn()} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Copy" }));

    expect(toast.error).toHaveBeenCalledWith("Enter or generate a password first.");
  });

  it("tells the admin when the browser refuses to copy", async () => {
    const user = userEvent.setup();
    render(<TemporaryPasswordField currentValue="Lari-pagi-2026" onGenerate={jest.fn()} />);
    jest.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("could not copy"));
  });
});
