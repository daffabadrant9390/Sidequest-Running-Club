import { Suspense } from "react";

import { ImageGridSkeleton } from "@/components/ui/skeleton-patterns";
import { GalleryScreen } from "@/features/gallery/components/gallery-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function GalleryPage() {
  // The filters live in the address, so the screen reads it in the browser.
  return (
    <Suspense fallback={<ImageGridSkeleton label="Loading the gallery…" />}>
      <GalleryScreen />
    </Suspense>
  );
}
