"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import { updateGalleryItem } from "../api/gallery-api";
import type { GalleryItem } from "../api/gallery-schemas";
import { GALLERY_QUERY_KEY } from "../hooks/use-gallery";
import { GalleryTagChooser } from "./gallery-tag-chooser";

const galleryItemFormSchema = z.object({
  caption: z.string().trim().max(200, "Use at most 200 characters."),
  altText: z.string().trim().max(200, "Use at most 200 characters."),
  tag: z
    .string()
    .trim()
    .min(1, "Choose a tag or type a new one.")
    .max(30, "Use at most 30 characters."),
  published: z.boolean(),
});

type GalleryItemFormValues = z.infer<typeof galleryItemFormSchema>;

interface GalleryItemDialogProps {
  item: GalleryItem;
  existingTags: string[];
  onClose: () => void;
}

/** Changes the caption, the alt text, the tag and the visibility of one gallery item. */
export function GalleryItemDialog({ item, existingTags, onClose }: GalleryItemDialogProps) {
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GalleryItemFormValues>({
    resolver: zodResolver(galleryItemFormSchema),
    defaultValues: {
      caption: item.caption ?? "",
      altText: item.altText ?? "",
      tag: item.tag,
      published: item.published,
    },
  });

  const saveItem = handleSubmit(async (values) => {
    try {
      await updateGalleryItem(item.id, {
        caption: values.caption === "" ? null : values.caption,
        altText: values.altText === "" ? null : values.altText,
        tag: values.tag,
        published: values.published,
      });
      await queryClient.invalidateQueries({ queryKey: GALLERY_QUERY_KEY });
      toast.success("Saved the changes.");
      onClose();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  });

  return (
    <Dialog title="Edit gallery item" onClose={onClose}>
      <form onSubmit={saveItem} noValidate className="mt-4 flex flex-col gap-4">
        <TextField
          label="Caption"
          placeholder="Sunrise at GBK"
          errorMessage={errors.caption?.message}
          {...register("caption")}
        />
        <TextField
          label="Alt text (optional)"
          hint="Describes the picture for screen readers. The caption is used when this is empty."
          errorMessage={errors.altText?.message}
          {...register("altText")}
        />
        <Controller
          control={control}
          name="tag"
          render={({ field }) => (
            <GalleryTagChooser
              existingTags={existingTags}
              value={field.value}
              onValueChange={field.onChange}
              errorMessage={errors.tag?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="published"
          render={({ field }) => (
            <CheckboxField
              label="Show on website"
              hint="Hidden items stay here but visitors cannot see them."
              checked={field.value}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
