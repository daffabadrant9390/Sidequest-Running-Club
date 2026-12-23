"use client";

import { AdminShellSkeleton } from "@/components/ui/skeleton-patterns";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useCurrentUser } from "../hooks/use-current-user";

/**
 * Keeps the dashboard for admins. The server checks the role on every request; this only sends the
 * person to the right screen instead of showing a screen full of errors.
 */
export function AdminSessionGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: currentUser, isPending, isError } = useCurrentUser();

  const nextPath =
    currentUser === null
      ? "/admin/log-in"
      : currentUser?.mustChangePassword
        ? "/admin/change-password"
        : null;

  useEffect(() => {
    if (nextPath) {
      router.replace(nextPath);
    }
  }, [nextPath, router]);

  if (isPending) {
    return <AdminShellSkeleton label="Loading…" />;
  }
  if (isError) {
    return (
      <p className="p-6 text-accent">
        We could not load your account. Refresh the page to try again.
      </p>
    );
  }
  if (!currentUser || nextPath) {
    return null;
  }
  if (currentUser.role !== "admin") {
    return <p className="p-6">This account does not have access to the dashboard.</p>;
  }
  return <>{children}</>;
}
