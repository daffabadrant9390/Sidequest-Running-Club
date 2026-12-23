import { requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  heroSlideListResponseSchema,
  heroSlideOrderResponseSchema,
  heroSlideResponseSchema,
  type HeroSlide,
  type HeroSlideList,
  type HeroSlideVisibility,
} from "./hero-slide-schemas";

/** Everything the backend needs to create or change a slide. */
export interface HeroSlideRequestBody {
  headline: string;
  subtitle: string | null;
  buttonLabel: string | null;
  buttonUrl: string | null;
  desktopMediaId: string;
  mobileMediaId: string | null;
  altText: string;
  focusX: number;
  focusY: number;
  active: boolean;
}

/** The filter is applied by the server, so only the matching slides travel to the browser. */
export async function listHeroSlides(
  visibility: HeroSlideVisibility = "all",
): Promise<HeroSlideList> {
  return requestJson({
    path: visibility === "all" ? "/api/hero-slides" : `/api/hero-slides?visibility=${visibility}`,
    responseSchema: heroSlideListResponseSchema,
  });
}

export async function createHeroSlide(body: HeroSlideRequestBody): Promise<HeroSlide> {
  const { slide } = await requestJson({
    path: "/api/hero-slides",
    method: "POST",
    body,
    responseSchema: heroSlideResponseSchema,
  });
  return slide;
}

export async function updateHeroSlide(
  slideId: string,
  changes: Partial<HeroSlideRequestBody>,
): Promise<HeroSlide> {
  const { slide } = await requestJson({
    path: `/api/hero-slides/${slideId}`,
    method: "PATCH",
    body: changes,
    responseSchema: heroSlideResponseSchema,
  });
  return slide;
}

export async function deleteHeroSlide(slideId: string): Promise<void> {
  await requestNoContent({ path: `/api/hero-slides/${slideId}`, method: "DELETE" });
}

/** Saves the new order. The list must hold every slide exactly once. */
export async function reorderHeroSlides(slideIds: string[]): Promise<HeroSlide[]> {
  const { slides } = await requestJson({
    path: "/api/hero-slides/order",
    method: "PUT",
    body: { slideIds },
    responseSchema: heroSlideOrderResponseSchema,
  });
  return slides;
}
