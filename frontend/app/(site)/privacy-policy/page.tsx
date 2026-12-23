import { LegalPageScreen } from "@/features/public-legal-pages/components/legal-page-screen";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: "How Sidequest Running Club collects, uses and protects your personal information.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return <LegalPageScreen kind="privacy-policy" />;
}
