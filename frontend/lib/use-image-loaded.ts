"use client";

import { useCallback, useState, type RefCallback } from "react";

/**
 * Tells whether an image has finished loading, so a placeholder can show until then. A photo that
 * arrives before the page is interactive never fires its load event in React, so the ref also
 * checks whether the browser already has the picture.
 */
export function useImageLoaded() {
  const [isLoaded, setIsLoaded] = useState(false);
  const imageRef: RefCallback<HTMLImageElement> = useCallback((image) => {
    if (image?.complete && image.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, []);
  const handleLoad = useCallback(() => setIsLoaded(true), []);
  return { isLoaded, imageRef, handleLoad };
}
