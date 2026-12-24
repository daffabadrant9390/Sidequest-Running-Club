import { fireEvent, render, screen } from "@testing-library/react";

import { useImageLoaded } from "./use-image-loaded";

function Probe({ isAlreadyLoaded }: { isAlreadyLoaded: boolean }) {
  const { isLoaded, imageRef, handleLoad } = useImageLoaded();
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={(image) => {
          if (image) {
            Object.defineProperty(image, "complete", {
              value: isAlreadyLoaded,
              configurable: true,
            });
            Object.defineProperty(image, "naturalWidth", {
              value: isAlreadyLoaded ? 800 : 0,
              configurable: true,
            });
          }
          imageRef(image);
        }}
        alt="probe"
        onLoad={handleLoad}
      />
      <p>{isLoaded ? "loaded" : "loading"}</p>
    </>
  );
}

describe("useImageLoaded", () => {
  it("is loading until the image fires its load event", () => {
    render(<Probe isAlreadyLoaded={false} />);

    expect(screen.getByText("loading")).toBeInTheDocument();
    fireEvent.load(screen.getByRole("img"));
    expect(screen.getByText("loaded")).toBeInTheDocument();
  });

  it("is loaded at once when the browser already has the picture", () => {
    render(<Probe isAlreadyLoaded />);

    expect(screen.getByText("loaded")).toBeInTheDocument();
  });
});
