import { Suspense } from "react";

import { HeroSlideEditScreen } from "@/features/hero-slides/components/hero-slide-edit-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

async function HeroSlideEditContent({ params }: PageProps<"/admin/hero-slides/[slideId]">) {
  const { slideId } = await params;
  return <HeroSlideEditScreen slideId={slideId} />;
}

export default function EditHeroSlidePage(props: PageProps<"/admin/hero-slides/[slideId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
      <HeroSlideEditContent {...props} />
    </Suspense>
  );
}
