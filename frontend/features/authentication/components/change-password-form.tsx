"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import { changeOwnPassword } from "../api/authentication-api";
import {
  changePasswordFormSchema,
  type ChangePasswordFormValues,
} from "../api/authentication-form-schemas";
import { CURRENT_USER_QUERY_KEY } from "../hooks/use-current-user";

export function ChangePasswordForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({ resolver: zodResolver(changePasswordFormSchema) });

  const submitNewPassword = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      const updatedUser = await changeOwnPassword({ currentPassword, newPassword });
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, updatedUser);
      toast.success("Your password has been changed.");
      router.replace("/admin");
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
      if (error instanceof ApiError && error.errorCode === "CURRENT_PASSWORD_WRONG") {
        setError("currentPassword", { message });
      }
      toast.error(message);
    }
  });

  return (
    <form onSubmit={submitNewPassword} noValidate className="flex flex-col gap-4">
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        errorMessage={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 12 characters."
        errorMessage={errors.newPassword?.message}
        {...register("newPassword")}
      />
      <TextField
        label="Repeat the new password"
        type="password"
        autoComplete="new-password"
        errorMessage={errors.confirmNewPassword?.message}
        {...register("confirmNewPassword")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
