"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TextField } from "@/components/ui/text-field";
import { MediaUploadField } from "@/features/media-uploads/components/media-upload-field";
import { ApiError } from "@/lib/api/api-error";

import { createHeroSlide, deleteHeroSlide, updateHeroSlide } from "../api/hero-slide-api";
import {
  EMPTY_HERO_SLIDE_FORM_VALUES,
  heroSlideFormSchema,
  toHeroSlideFormValues,
  toHeroSlideRequestBody,
  type HeroSlideFormValues,
} from "../api/hero-slide-form-schemas";
import type { HeroSlide } from "../api/hero-slide-schemas";
import { HERO_SLIDES_QUERY_KEY } from "../hooks/use-hero-slides";
import { FocusPointPicker } from "./focus-point-picker";

type HeroSlideFormProps = { mode: "create" } | { mode: "edit"; slide: HeroSlide };

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-(--radius-card) border border-border bg-card p-4 sm:p-5">
      <h2 className="font-heading text-lg uppercase">{title}</h2>
      {children}
    </section>
  );
}

function FocusDot({ focusX, focusY }: { focusX: number; focusY: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent shadow"
      style={{ left: `${focusX}%`, top: `${focusY}%` }}
    />
  );
}

/** Creates a hero slide or changes one. Every field is checked before anything is sent. */
export function HeroSlideForm(props: HeroSlideFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [uploadsInProgress, setUploadsInProgress] = useState(0);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const slideBeingEdited = props.mode === "edit" ? props.slide : null;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HeroSlideFormValues>({
    resolver: zodResolver(heroSlideFormSchema),
    defaultValues: slideBeingEdited
      ? toHeroSlideFormValues(slideBeingEdited)
      : EMPTY_HERO_SLIDE_FORM_VALUES,
  });

  const focusX = useWatch({ control, name: "focusX" });
  const focusY = useWatch({ control, name: "focusY" });
  const trackUpload = (isBusy: boolean) =>
    setUploadsInProgress((count) => count + (isBusy ? 1 : -1));

  const submitForm = handleSubmit(async (values) => {
    const requestBody = toHeroSlideRequestBody(values);
    try {
      if (slideBeingEdited) {
        await updateHeroSlide(slideBeingEdited.id, requestBody);
        await queryClient.invalidateQueries({ queryKey: HERO_SLIDES_QUERY_KEY });
        toast.success("Saved the slide.");
      } else {
        await createHeroSlide(requestBody);
        await queryClient.invalidateQueries({ queryKey: HERO_SLIDES_QUERY_KEY });
        toast.success(`"${values.headline}" was added to the hero.`);
        router.replace("/admin/hero-slides");
      }
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  const removeSlide = async () => {
    if (!slideBeingEdited) {
      return;
    }
    try {
      await deleteHeroSlide(slideBeingEdited.id);
      await queryClient.invalidateQueries({ queryKey: HERO_SLIDES_QUERY_KEY });
      toast.success(`"${slideBeingEdited.headline}" was deleted.`);
      router.replace("/admin/hero-slides");
    } catch (error) {
      setIsDeleteDialogOpen(false);
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <form onSubmit={submitForm} noValidate className="flex flex-col gap-6">
      <FormSection title="Media">
        <Controller
          control={control}
          name="desktopMedia"
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              <MediaUploadField
                label="Desktop media"
                accepted={{ imagePurpose: "hero-slide-image", videoPurpose: "hero-slide-video" }}
                value={field.value}
                onChange={field.onChange}
                onBusyChange={trackUpload}
                isRemovable={false}
                hint="Landscape 16:9, at least 1920 × 1080. A picture is up to 15 MB. A video is MP4 or MOV, 5 to 15 seconds, up to 50 MB."
                previewOverlay={<FocusDot focusX={focusX} focusY={focusY} />}
              />
              {errors.desktopMedia?.message ? (
                <p role="alert" className="text-sm font-medium text-accent">
                  {errors.desktopMedia.message}
                </p>
              ) : null}
            </div>
          )}
        />
        <Controller
          control={control}
          name="mobileMedia"
          render={({ field }) => (
            <MediaUploadField
              label="Mobile picture (optional)"
              accepted={{ imagePurpose: "hero-slide-image" }}
              value={field.value}
              onChange={field.onChange}
              onBusyChange={trackUpload}
              previewAspectClassName="aspect-[4/5]"
              hint="Portrait 4:5 or 9:16. Without it, phones show the desktop media cropped around the focus point."
            />
          )}
        />
        <FocusPointPicker
          focusX={focusX}
          focusY={focusY}
          onChange={(focus) => {
            setValue("focusX", focus.focusX, { shouldDirty: true });
            setValue("focusY", focus.focusY, { shouldDirty: true });
          }}
        />
      </FormSection>

      <FormSection title="Text">
        <TextField
          label="Headline"
          placeholder="Run with us"
          errorMessage={errors.headline?.message}
          {...register("headline")}
        />
        <TextField
          label="Subtitle"
          placeholder="Every Sunday morning in Jakarta"
          errorMessage={errors.subtitle?.message}
          {...register("subtitle")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Button text"
            placeholder="Join the run"
            hint="Leave empty for a slide without a button."
            errorMessage={errors.buttonLabel?.message}
            {...register("buttonLabel")}
          />
          <TextField
            label="Button goes to"
            placeholder="/weekly-run"
            hint="A page such as /weekly-run, or a web address."
            errorMessage={errors.buttonUrl?.message}
            {...register("buttonUrl")}
          />
        </div>
        <TextField
          label="Alt text"
          placeholder="Runners crossing the bridge at sunrise"
          hint="Describes the picture for people who use a screen reader."
          errorMessage={errors.altText?.message}
          {...register("altText")}
        />
      </FormSection>

      <FormSection title="Visibility">
        <Controller
          control={control}
          name="active"
          render={({ field }) => (
            <CheckboxField
              label="Show on website"
              hint="Up to 6 slides can be shown at the same time. Hidden slides are kept here."
              checked={field.value}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </FormSection>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="submit" disabled={isSubmitting || uploadsInProgress > 0}>
          {isSubmitting
            ? "Saving…"
            : uploadsInProgress > 0
              ? "Uploading…"
              : slideBeingEdited
                ? "Save slide"
                : "Add slide"}
        </Button>
        {slideBeingEdited ? (
          <Button variant="danger" onClick={() => setIsDeleteDialogOpen(true)}>
            <Trash2 aria-hidden="true" className="size-4" />
            Delete slide
          </Button>
        ) : null}
      </div>

      {isDeleteDialogOpen && slideBeingEdited ? (
        <ConfirmDialog
          title="Delete slide"
          description={`"${slideBeingEdited.headline}" will be removed from the hero. The uploaded file stays in storage.`}
          confirmLabel="Delete"
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={removeSlide}
        />
      ) : null}
    </form>
  );
}
