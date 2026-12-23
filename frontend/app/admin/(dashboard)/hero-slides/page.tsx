import { Suspense } from "react";

import { MediaRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { HeroSlideListScreen } from "@/features/hero-slides/components/hero-slide-list-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function HeroSlidesPage() {
  // The filters live in the address, so the screen reads it in the browser.
  return (
    <Suspense fallback={<MediaRowListSkeleton label="Loading the slides…" hasHandle />}>
      <HeroSlideListScreen />
    </Suspense>
  );
}
