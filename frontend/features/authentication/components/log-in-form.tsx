"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/api-error";

import { logIn } from "../api/authentication-api";
import { logInFormSchema, type LogInFormValues } from "../api/authentication-form-schemas";
import { CURRENT_USER_QUERY_KEY } from "../hooks/use-current-user";

export function LogInForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LogInFormValues>({ resolver: zodResolver(logInFormSchema) });

  const submitLogIn = handleSubmit(async (credentials) => {
    try {
      const signedInUser = await logIn(credentials);
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, signedInUser);
      toast.success(`Welcome back, ${signedInUser.displayName}.`);
      router.replace(signedInUser.mustChangePassword ? "/admin/change-password" : "/admin");
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
      if (error instanceof ApiError && error.errorCode === "INVALID_CREDENTIALS") {
        setError("password", { message });
      }
      toast.error(message);
    }
  });

  return (
    <form onSubmit={submitLogIn} noValidate className="flex flex-col gap-4">
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        errorMessage={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        errorMessage={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
