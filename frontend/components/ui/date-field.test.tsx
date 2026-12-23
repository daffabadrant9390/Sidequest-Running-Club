import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { DateField, formatCalendarDate, parseCalendarDate } from "./date-field";

function Harness({
  initialValue = "",
  earliestDate,
}: {
  initialValue?: string;
  earliestDate?: string;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <>
      <DateField
        label="Date"
        value={value}
        onValueChange={setValue}
        {...(earliestDate ? { earliestDate } : {})}
      />
      <output data-testid="value">{value || "empty"}</output>
    </>
  );
}

describe("calendar date helpers", () => {
  it("turns text into a calendar date and back without shifting the day", () => {
    const date = parseCalendarDate("2026-12-27");

    expect(date?.getDate()).toBe(27);
    expect(date?.getMonth()).toBe(11);
    expect(formatCalendarDate(date as Date)).toBe("2026-12-27");
  });

  it("pads small numbers and refuses text that is not a date", () => {
    expect(formatCalendarDate(new Date(2027, 0, 4))).toBe("2027-01-04");
    expect(parseCalendarDate("")).toBeUndefined();
    expect(parseCalendarDate("27/12/2026")).toBeUndefined();
  });
});

describe("DateField", () => {
  it("shows the placeholder while no date is chosen", () => {
    render(<Harness />);

    expect(screen.getByLabelText("Date")).toHaveTextContent("Choose a date");
  });

  it("shows the chosen date in a readable form and opens on that month", async () => {
    render(<Harness initialValue="2026-12-27" />);

    expect(screen.getByLabelText("Date")).toHaveTextContent("Sun, 27 Dec 2026");
    await userEvent.click(screen.getByLabelText("Date"));

    expect(screen.getByRole("dialog", { name: "Date calendar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /December 27th, 2026, selected/ }),
    ).toBeInTheDocument();
  });

  it("chooses a day, reports it as YYYY-MM-DD and closes the calendar", async () => {
    render(<Harness initialValue="2026-12-27" />);

    await userEvent.click(screen.getByLabelText("Date"));
    await userEvent.click(screen.getByRole("button", { name: /December 31st, 2026/ }));

    expect(screen.getByTestId("value")).toHaveTextContent("2026-12-31");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves to another month", async () => {
    render(<Harness initialValue="2026-12-27" />);

    await userEvent.click(screen.getByLabelText("Date"));
    await userEvent.click(screen.getByRole("button", { name: "Go to the Next Month" }));
    await userEvent.click(screen.getByRole("button", { name: /January 5th, 2027/ }));

    expect(screen.getByTestId("value")).toHaveTextContent("2027-01-05");
  });

  it("does not allow days before the earliest date", async () => {
    render(<Harness initialValue="2026-12-27" earliestDate="2026-12-20" />);

    await userEvent.click(screen.getByLabelText("Date"));

    expect(screen.getByRole("button", { name: /December 19th, 2026/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /December 21st, 2026/ })).toBeEnabled();
  });

  it("connects the hint and the error, and cannot be opened while disabled", async () => {
    render(
      <DateField
        label="Date"
        value=""
        onValueChange={() => undefined}
        hint="Jakarta date."
        errorMessage="Choose a date."
        disabled
      />,
    );

    expect(screen.getByLabelText("Date")).toHaveAccessibleDescription(
      "Jakarta date. Choose a date.",
    );
    await userEvent.click(screen.getByLabelText("Date"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("tells the form when the person leaves the field", async () => {
    const onBlur = jest.fn();
    render(<DateField label="Date" value="" onValueChange={() => undefined} onBlur={onBlur} />);

    screen.getByLabelText("Date").focus();
    await userEvent.tab();

    expect(onBlur).toHaveBeenCalled();
  });
});
