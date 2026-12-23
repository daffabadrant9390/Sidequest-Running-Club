import { UpcomingSoonPage } from "@/features/public-site/components/upcoming-soon-page";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";

export const metadata = buildPageMetadata({
  title: "Partners",
  description: "Sidequest partners are coming soon.",
  path: "/partners",
  isHiddenFromSearch: true,
});

export default function PartnersPage() {
  return (
    <UpcomingSoonPage
      label="Partners"
      title="Partners"
      description="We are building partnerships with brands and communities. Want to work with us? Send us a message."
    />
  );
}
