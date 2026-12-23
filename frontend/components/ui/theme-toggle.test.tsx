import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { THEME_STORAGE_KEY } from "@/lib/theme/theme-preference";

import { ThemeToggle } from "./theme-toggle";

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("ThemeToggle", () => {
  it("starts on system and says what the next press does", () => {
    render(<ThemeToggle />);

    expect(
      screen.getByRole("button", { name: "Theme: System. Switch to Light." }),
    ).toBeInTheDocument();
  });

  it("goes through light, dark and back to system, saving each choice", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: /Theme: System/ }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    await user.click(screen.getByRole("button", { name: /Theme: Light/ }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await user.click(screen.getByRole("button", { name: /Theme: Dark/ }));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole("button", { name: /Theme: System/ })).toBeInTheDocument();
  });

  it("starts on the saved choice", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    render(<ThemeToggle showLabel />);

    expect(screen.getByRole("button", { name: /Theme: Dark/ })).toHaveTextContent("Theme: Dark");
  });

  it("keeps two toggles on a page in step", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ThemeToggle className="min-h-11" />
        <ThemeToggle showLabel className="min-h-11" />
      </>,
    );

    await user.click(screen.getAllByRole("button")[0]!);

    expect(screen.getAllByRole("button", { name: /Theme: Light/ })).toHaveLength(2);
  });
});
