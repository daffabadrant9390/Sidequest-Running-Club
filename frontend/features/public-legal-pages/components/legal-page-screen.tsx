import { JsonLd } from "@/components/seo/json-ld";
import { getPublicLegalPage } from "@/features/public-site/api/public-site-api";
import {
  LEGAL_PAGE_LABELS,
  LEGAL_PAGE_PATHS,
  type LegalPageKind,
} from "@/features/legal-pages/api/legal-page-schemas";
import { buildBreadcrumbStructuredData } from "@/lib/seo/structured-data";

import { LegalPageMaintenance } from "./legal-page-maintenance";
import { LegalPageView } from "./legal-page-view";

/** The page of one legal document: the content when it is published, a notice when it is not. */
export async function LegalPageScreen({ kind }: { kind: LegalPageKind }) {
  const legalPage = await getPublicLegalPage(kind);

  if (legalPage === null) {
    return <LegalPageMaintenance title={LEGAL_PAGE_LABELS[kind]} />;
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbStructuredData([
          { name: "Home", path: "/" },
          { name: legalPage.page.title, path: LEGAL_PAGE_PATHS[kind] },
        ])}
      />
      <LegalPageView legalPage={legalPage} />
    </>
  );
}
