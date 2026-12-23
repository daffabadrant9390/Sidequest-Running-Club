import { RunForm } from "@/features/weekly-runs/components/run-form";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function NewRunPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl sm:text-3xl uppercase">New run</h1>
      <RunForm mode="create" />
    </div>
  );
}
