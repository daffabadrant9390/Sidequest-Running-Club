import { LegalPagesScreen } from "@/features/legal-pages/components/legal-pages-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function LegalPagesPage() {
  return <LegalPagesScreen />;
}
