import { DashboardHome } from "@/features/dashboard/components/dashboard-home";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function AdminDashboardPage() {
  return <DashboardHome />;
}
