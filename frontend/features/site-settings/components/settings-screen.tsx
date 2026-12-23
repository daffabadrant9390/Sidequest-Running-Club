"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { FormSkeleton } from "@/components/ui/skeleton-patterns";
import { ErrorState } from "@/components/ui/state-panels";
import { ChangePasswordForm } from "@/features/authentication/components/change-password-form";
import { ApiError } from "@/lib/api/api-error";

import { updateSiteSettings } from "../api/site-settings-api";
import {
  siteSettingsFormSchema,
  toSiteSettingsFormValues,
  toSiteSettingsRequestBody,
  type SiteSettingsFormValues,
} from "../api/site-settings-form-schemas";
import type { SiteSettings } from "../api/site-settings-schemas";
import { SITE_SETTINGS_QUERY_KEY, useSiteSettings } from "../hooks/use-site-settings";

function SettingsForm({ settings }: { settings: SiteSettings }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SiteSettingsFormValues>({
    resolver: zodResolver(siteSettingsFormSchema),
    defaultValues: toSiteSettingsFormValues(settings),
  });

  const saveSettings = handleSubmit(async (values) => {
    try {
      const savedSettings = await updateSiteSettings(toSiteSettingsRequestBody(values));
      queryClient.setQueryData(SITE_SETTINGS_QUERY_KEY, savedSettings);
      reset(toSiteSettingsFormValues(savedSettings));
      toast.success("Settings saved. The website shows them right away.");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <form
      onSubmit={saveSettings}
      noValidate
      className="flex flex-col gap-4 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5"
    >
      <h2 className="font-heading text-lg uppercase">Contact and social links</h2>
      <TextField
        label="Contact email"
        type="email"
        autoComplete="off"
        placeholder="hello@sidequest.id"
        hint="Shown on the Contact page and in the footer."
        errorMessage={errors.contactEmail?.message}
        {...register("contactEmail")}
      />
      <TextField
        label="WhatsApp number"
        type="tel"
        autoComplete="off"
        placeholder="08123456789"
        hint="Used for the WhatsApp button on the Contact page."
        errorMessage={errors.whatsappNumber?.message}
        {...register("whatsappNumber")}
      />
      <TextField
        label="WhatsApp channel link"
        type="url"
        autoComplete="off"
        placeholder="https://whatsapp.com/channel/…"
        hint="Used for the Join the WhatsApp channel button on the Weekly Run page and in the footer."
        errorMessage={errors.whatsappChannelUrl?.message}
        {...register("whatsappChannelUrl")}
      />
      <TextField
        label="Instagram"
        autoComplete="off"
        placeholder="sidequestrunners"
        hint="Your username without the web address. Used in the header, the footer and the Contact page."
        errorMessage={errors.instagramHandle?.message}
        {...register("instagramHandle")}
      />
      <TextField
        label="Threads"
        autoComplete="off"
        placeholder="sidequestrunners"
        hint="Your username without the web address. Used in the footer and the Contact page."
        errorMessage={errors.threadsHandle?.message}
        {...register("threadsHandle")}
      />
      <TextField
        label="Strava club"
        type="url"
        autoComplete="off"
        placeholder="https://www.strava.com/clubs/…"
        hint="Used in the footer and the Contact page."
        errorMessage={errors.stravaClubUrl?.message}
        {...register("stravaClubUrl")}
      />
      <TextField
        label="Footer line"
        autoComplete="off"
        placeholder="No pace. No pressure. Just run."
        hint="The short sentence under the logo in the footer."
        errorMessage={errors.footerLine?.message}
        {...register("footerLine")}
      />
      <div>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

export function SettingsScreen() {
  const { data: settings, isPending, isError, error, refetch } = useSiteSettings();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-heading text-2xl sm:text-3xl uppercase">Settings</h1>
      {isPending ? (
        <FormSkeleton label="Loading the settings…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the settings."}
          onRetry={() => void refetch()}
        />
      ) : (
        <SettingsForm settings={settings} />
      )}

      <section className="flex flex-col gap-4 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5">
        <h2 className="font-heading text-lg uppercase">Change password</h2>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
