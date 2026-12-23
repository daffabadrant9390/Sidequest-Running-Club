import { z } from "zod";

export const CONTACT_TOPIC_OPTIONS = [
  { value: "join-the-club", label: "Join the club" },
  { value: "collaboration", label: "Collaboration or sponsorship" },
  { value: "event-support", label: "Event or race support" },
  { value: "other", label: "Other" },
] as const;

const TOPIC_VALUES: string[] = CONTACT_TOPIC_OPTIONS.map((option) => option.value);

/** The same limits the backend applies. */
export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(100, "Keep your name under 100 letters."),
  contact: z
    .string()
    .trim()
    .min(3, "Tell us how to reach you, such as a WhatsApp number or an email.")
    .max(200, "That is too long."),
  topic: z.string().refine((topic) => TOPIC_VALUES.includes(topic), "Choose what this is about."),
  message: z
    .string()
    .trim()
    .min(5, "Write at least a few words.")
    .max(2000, "Keep your message under 2000 letters."),
  /** A hidden field. People never see it, so a filled value means a bot. */
  website: z.string().max(200).optional(),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;
