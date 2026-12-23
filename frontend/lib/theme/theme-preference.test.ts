import {
  applyThemePreference,
  buildThemeInitScript,
  getNextThemePreference,
  parseThemePreference,
  readStoredThemePreference,
  resolveTheme,
  saveThemePreference,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
} from "./theme-preference";

function pretendTheDeviceIs(mode: "dark" | "light") {
  window.matchMedia = ((query: string) =>
    ({
      matches: mode === "dark",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = "";
  pretendTheDeviceIs("light");
});

describe("theme choices", () => {
  it("reads only light and dark from storage, everything else is system", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("blue")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("goes system, light, dark and around again", () => {
    expect(getNextThemePreference("system")).toBe("light");
    expect(getNextThemePreference("light")).toBe("dark");
    expect(getNextThemePreference("dark")).toBe("system");
  });

  it("follows the device only for system", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("saving and showing the theme", () => {
  it("saves dark, shows it on the page and tells the toggles", () => {
    const listener = jest.fn();
    window.addEventListener(THEME_CHANGE_EVENT, listener);

    saveThemePreference("dark");

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(readStoredThemePreference()).toBe("dark");
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
  });

  it("forgets the choice for system and follows the device", () => {
    pretendTheDeviceIs("dark");
    saveThemePreference("light");

    saveThemePreference("system");

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("still shows the theme when storage is blocked", () => {
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => saveThemePreference("dark")).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(readStoredThemePreference()).toBe("system");
    jest.restoreAllMocks();
  });

  it("applies a choice without saving it", () => {
    applyThemePreference("dark");

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });
});

describe("buildThemeInitScript", () => {
  const runScript = () => new Function(buildThemeInitScript())();

  it("uses the saved dark choice before the page is drawn", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");

    runScript();

    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("follows a dark device when nothing is saved", () => {
    pretendTheDeviceIs("dark");

    runScript();

    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("keeps a saved light choice on a dark device", () => {
    pretendTheDeviceIs("dark");
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");

    runScript();

    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("does nothing, and does not throw, when the browser blocks storage", () => {
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(runScript).not.toThrow();
    jest.restoreAllMocks();
  });
});
