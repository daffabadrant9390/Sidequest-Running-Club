import { LegalPageScreen } from "@/features/public-legal-pages/components/legal-page-screen";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";

export const metadata = buildPageMetadata({
  title: "Terms and Conditions",
  description: "The terms for joining Sidequest Running Club runs and using this website.",
  path: "/terms-and-conditions",
});

export default function TermsAndConditionsPage() {
  return <LegalPageScreen kind="terms-and-conditions" />;
}
