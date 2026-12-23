import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { formatCalendarDate } from "../date-field";

/** Opens a drop-down or combobox list and clicks the option with the given name. */
export async function chooseListOption(trigger: HTMLElement, optionName: string | RegExp) {
  await userEvent.click(trigger);
  await userEvent.click(await screen.findByRole("option", { name: optionName }));
}

/**
 * Opens a date field, moves the calendar to next month and clicks one day.
 * Returns the chosen date as YYYY-MM-DD, so a test can check what was sent.
 */
export async function chooseDayOfNextMonth(
  trigger: HTMLElement,
  dayOfMonth: number,
): Promise<string> {
  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole("button", { name: "Go to the Next Month" }));
  const dayButton = screen
    .getAllByRole("button")
    .find((button) => button.textContent === String(dayOfMonth));
  if (!dayButton) {
    throw new Error(`The calendar has no button for day ${dayOfMonth}.`);
  }
  await userEvent.click(dayButton);
  const today = new Date();
  return formatCalendarDate(new Date(today.getFullYear(), today.getMonth() + 1, dayOfMonth));
}
