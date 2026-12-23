import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/ui/theme-toggle";

/** The centered card used by the log-in and change-password screens. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="relative flex flex-1 items-center justify-center p-4">
      <ThemeToggle className="absolute top-4 right-4 min-h-11 min-w-11 rounded-full" />
      <section className="w-full max-w-md rounded-(--radius-card) border border-border bg-card p-6 sm:p-8">
        <h1 className="font-heading text-2xl uppercase">{title}</h1>
        <p className="mt-2 mb-6 text-muted-foreground">{description}</p>
        {children}
      </section>
    </main>
  );
}
