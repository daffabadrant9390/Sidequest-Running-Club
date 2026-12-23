import type { Metadata } from "next";

import { JsonLd } from "@/components/seo/json-ld";
import { getPublicNextRun } from "@/features/public-site/api/public-site-api";
import { describeWeeklyRunPage } from "@/features/public-site/api/weekly-run-seo";
import { WeeklyRunScreen } from "@/features/public-weekly-run/components/weekly-run-screen";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";
import {
  buildBreadcrumbStructuredData,
  buildRunEventStructuredData,
} from "@/lib/seo/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const nextRun = (await getPublicNextRun())?.run ?? null;
  const { title, description } = describeWeeklyRunPage(nextRun);
  return buildPageMetadata({
    title,
    description,
    path: "/weekly-run",
    imageUrl: nextRun?.banner?.publicUrl,
    imageAlt: nextRun ? `Banner of ${nextRun.title}` : undefined,
  });
}

/** The page is built on the server with the run in it, then the browser keeps the spots left fresh. */
export default async function WeeklyRunPage() {
  const nextRun = await getPublicNextRun();

  return (
    <>
      {nextRun?.run ? <JsonLd data={buildRunEventStructuredData(nextRun.run)} /> : null}
      <JsonLd
        data={buildBreadcrumbStructuredData([
          { name: "Home", path: "/" },
          { name: "Weekly run", path: "/weekly-run" },
        ])}
      />
      <WeeklyRunScreen {...(nextRun ? { initialRun: nextRun.run } : {})} />
    </>
  );
}
