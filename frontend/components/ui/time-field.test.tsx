import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { chooseListOption } from "./test-support/choose-form-options";
import { TimeField } from "./time-field";

function Harness({ initialValue = "" }: { initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  return (
    <>
      <TimeField label="Gathering time" value={value} onValueChange={setValue} />
      <output data-testid="value">{value || "empty"}</output>
    </>
  );
}

describe("TimeField", () => {
  it("shows the placeholder while no time is chosen", () => {
    render(<Harness />);

    expect(screen.getByLabelText("Gathering time")).toHaveTextContent("Choose a time");
  });

  it("offers every five minutes of the day", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Gathering time"));

    expect(screen.getAllByRole("option")).toHaveLength(24 * 12);
    expect(screen.getByRole("option", { name: "00:00" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "23:55" })).toBeInTheDocument();
  });

  it("chooses a time", async () => {
    render(<Harness />);

    await chooseListOption(screen.getByLabelText("Gathering time"), "06:30");

    expect(screen.getByTestId("value")).toHaveTextContent("06:30");
    expect(screen.getByLabelText("Gathering time")).toHaveTextContent("06:30");
  });

  it("jumps to a time that is typed without the colon", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Gathering time"));
    await userEvent.type(
      screen.getByRole("combobox", { name: "Type a time, such as 0630" }),
      "0645",
    );

    expect(screen.getByRole("option", { name: "06:45" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "07:00" })).not.toBeInTheDocument();
  });

  it("keeps a saved time that is not on a five-minute step", async () => {
    render(<Harness initialValue="06:07" />);

    expect(screen.getByLabelText("Gathering time")).toHaveTextContent("06:07");
    await userEvent.click(screen.getByLabelText("Gathering time"));
    expect(screen.getByRole("option", { name: /^06:07/ })).toBeInTheDocument();
  });

  it("says so when the typed time does not exist", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByLabelText("Gathering time"));
    await userEvent.type(
      screen.getByRole("combobox", { name: "Type a time, such as 0630" }),
      "zzz",
    );

    expect(screen.getByText("There is no such time.")).toBeInTheDocument();
  });

  it("connects the hint and the error, and cannot be opened while disabled", async () => {
    render(
      <TimeField
        label="Gathering time"
        value=""
        onValueChange={() => undefined}
        hint="Jakarta time."
        errorMessage="Choose a time."
        disabled
      />,
    );

    expect(screen.getByLabelText("Gathering time")).toHaveAccessibleDescription(
      "Jakarta time. Choose a time.",
    );
    await userEvent.click(screen.getByLabelText("Gathering time"));
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
