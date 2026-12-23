import { UpcomingSoonPage } from "@/features/public-site/components/upcoming-soon-page";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";

export const metadata = buildPageMetadata({
  title: "Membership",
  description: "Sidequest membership is coming soon.",
  path: "/membership",
  isHiddenFromSearch: true,
});

export default function MembershipPage() {
  return (
    <UpcomingSoonPage
      label="Membership"
      title="Membership"
      description="We are planning a Sidequest membership. For now, everyone is welcome at the weekly run."
    />
  );
}
