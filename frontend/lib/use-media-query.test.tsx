import { renderToString } from "react-dom/server";
import { act, render, screen } from "@testing-library/react";

import { useMediaQuery } from "./use-media-query";

function ShowMatch() {
  const matches = useMediaQuery("(min-width: 768px)");
  return <p>{matches === null ? "unknown" : matches ? "wide" : "narrow"}</p>;
}

describe("useMediaQuery", () => {
  afterEach(() => jest.restoreAllMocks());

  it("does not know the screen while rendering on the server", () => {
    expect(renderToString(<ShowMatch />)).toContain("unknown");
  });

  it("reports the screen in the browser and follows changes", () => {
    let notifyChange: () => void = () => {};
    let matches = true;
    jest.spyOn(window, "matchMedia").mockImplementation(
      () =>
        ({
          get matches() {
            return matches;
          },
          addEventListener: (_event: string, listener: () => void) => {
            notifyChange = listener;
          },
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    render(<ShowMatch />);
    expect(screen.getByText("wide")).toBeInTheDocument();

    matches = false;
    act(() => notifyChange());

    expect(screen.getByText("narrow")).toBeInTheDocument();
  });
});
