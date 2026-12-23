import type { ReactNode } from "react";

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
    <main className="flex flex-1 items-center justify-center p-4">
      <section className="w-full max-w-md rounded-(--radius-card) border border-border bg-card p-6 sm:p-8">
        <h1 className="font-heading text-2xl uppercase">{title}</h1>
        <p className="mt-2 mb-6 text-muted-foreground">{description}</p>
        {children}
      </section>
    </main>
  );
}
