import { useQuery } from "@tanstack/react-query";

import { listHeroSlides } from "../api/hero-slide-api";
import type { HeroSlideVisibility } from "../api/hero-slide-schemas";

export const HERO_SLIDES_QUERY_KEY = ["hero-slides"] as const;

/** Invalidating HERO_SLIDES_QUERY_KEY refreshes every filtered copy as well. */
export function useHeroSlides(visibility: HeroSlideVisibility = "all") {
  return useQuery({
    queryKey: [...HERO_SLIDES_QUERY_KEY, visibility],
    queryFn: () => listHeroSlides(visibility),
  });
}
