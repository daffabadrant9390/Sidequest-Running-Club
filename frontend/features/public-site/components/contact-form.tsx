"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { ApiError } from "@/lib/api/api-error";

import { submitContactMessage } from "../api/contact-api";
import {
  CONTACT_TOPIC_OPTIONS,
  contactFormSchema,
  type ContactFormValues,
} from "../api/contact-form-schema";

const EMPTY_FORM: ContactFormValues = {
  name: "",
  contact: "",
  topic: "",
  message: "",
  website: "",
};

/** The contact form. It checks every answer before it sends, and the server checks them again. */
export function ContactForm() {
  const [isSent, setIsSent] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: EMPTY_FORM,
  });

  const submitForm = handleSubmit(async (values) => {
    try {
      await submitContactMessage(values);
      setIsSent(true);
      reset(EMPTY_FORM);
      toast.success("Message sent. We will get back to you soon.");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  if (isSent) {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <h2 className="font-heading text-2xl sm:text-3xl uppercase">Thank you</h2>
        <p className="text-muted-foreground">
          Your message is with us. We will reply to the WhatsApp number or email you left.
        </p>
        <Button variant="secondary" onClick={() => setIsSent(false)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submitForm} noValidate className="flex flex-col gap-5">
      <TextField
        label="Your name"
        autoComplete="name"
        placeholder="Your name"
        errorMessage={errors.name?.message}
        {...register("name")}
      />
      <TextField
        label="WhatsApp number or email"
        autoComplete="email"
        placeholder="08xx xxxx xxxx or you@example.com"
        errorMessage={errors.contact?.message}
        {...register("contact")}
      />
      <Controller
        control={control}
        name="topic"
        render={({ field }) => (
          <SelectField
            label="What is this about?"
            placeholder="Choose a topic"
            options={CONTACT_TOPIC_OPTIONS}
            value={field.value}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
            errorMessage={errors.topic?.message}
          />
        )}
      />
      <TextareaField
        label="Your message"
        placeholder="How can we help?"
        maxLength={2000}
        errorMessage={errors.message?.message}
        {...register("message")}
      />
      {/* A trap for bots. People cannot see it or reach it with the keyboard. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>
      <Button type="submit" disabled={isSubmitting} className="min-h-[54px]">
        {isSubmitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
