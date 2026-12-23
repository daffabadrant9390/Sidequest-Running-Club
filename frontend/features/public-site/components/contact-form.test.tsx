import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { chooseListOption } from "@/components/ui/test-support/choose-form-options";
import { ApiError } from "@/lib/api/api-error";

import { submitContactMessage } from "../api/contact-api";
import { ContactForm } from "./contact-form";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("../api/contact-api", () => ({ submitContactMessage: jest.fn() }));

const submitMock = jest.mocked(submitContactMessage);

beforeEach(() => {
  jest.clearAllMocks();
  submitMock.mockResolvedValue(undefined);
});

async function fillForm() {
  await userEvent.type(screen.getByLabelText("Your name"), "Rani");
  await userEvent.type(screen.getByLabelText("WhatsApp number or email"), "08123456789");
  await chooseListOption(screen.getByLabelText("What is this about?"), "Join the club");
  await userEvent.type(screen.getByLabelText("Your message"), "Can I join the next run?");
}

describe("ContactForm", () => {
  it("explains what is missing and sends nothing", async () => {
    render(<ContactForm />);

    await userEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Choose what this is about.")).toBeInTheDocument();
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("sends the message, thanks the visitor and lets them write another", async () => {
    render(<ContactForm />);
    await fillForm();

    await userEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Thank you")).toBeInTheDocument();
    expect(submitMock).toHaveBeenCalledWith({
      name: "Rani",
      contact: "08123456789",
      topic: "join-the-club",
      message: "Can I join the next run?",
      website: "",
    });
    expect(toast.success).toHaveBeenCalledWith("Message sent. We will get back to you soon.");

    await userEvent.click(screen.getByRole("button", { name: "Send another message" }));
    expect(screen.getByLabelText("Your name")).toHaveValue("");
  });

  it("shows the reason the server gives", async () => {
    submitMock.mockRejectedValue(
      new ApiError(429, "RATE_LIMITED", "Too many messages. Try later."),
    );
    render(<ContactForm />);
    await fillForm();

    await userEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(toast.error).toHaveBeenCalledWith("Too many messages. Try later.");
    expect(screen.queryByText("Thank you")).not.toBeInTheDocument();
  });

  it("shows a general message for an unexpected failure", async () => {
    submitMock.mockRejectedValue(new Error("boom"));
    render(<ContactForm />);
    await fillForm();

    await userEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again.");
  });
});
