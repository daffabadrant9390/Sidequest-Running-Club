import { Suspense } from "react";

import { MessageListSkeleton } from "@/components/ui/skeleton-patterns";
import { ContactMessageScreen } from "@/features/contact-messages/components/contact-message-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function MessagesPage() {
  return (
    <Suspense fallback={<MessageListSkeleton label="Loading messages…" />}>
      <ContactMessageScreen />
    </Suspense>
  );
}
