import { useQuery } from "@tanstack/react-query";

import { getLegalPage } from "../api/legal-page-api";
import type { LegalPageKind } from "../api/legal-page-schemas";

export const LEGAL_PAGE_QUERY_KEY = ["legal-page"] as const;

export function useLegalPage(kind: LegalPageKind) {
  return useQuery({
    queryKey: [...LEGAL_PAGE_QUERY_KEY, kind],
    queryFn: () => getLegalPage(kind),
  });
}
