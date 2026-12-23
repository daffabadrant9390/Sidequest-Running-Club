import { z } from "zod";

import { requestJson } from "@/lib/api/request-json";

import type { ContactFormValues } from "./contact-form-schema";

const contactReceiptSchema = z.object({ received: z.boolean() });

/** Sends a message from the contact form to the club. */
export async function submitContactMessage(values: ContactFormValues): Promise<void> {
  await requestJson({
    path: "/api/public/messages",
    method: "POST",
    body: values,
    responseSchema: contactReceiptSchema,
  });
}
