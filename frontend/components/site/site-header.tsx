"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { joinClassNames } from "@/lib/class-names";

import { MobileNavigationDrawer } from "./mobile-navigation-drawer";

const NAVIGATION_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Weekly Run", href: "/weekly-run" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
] as const;

/** The top bar of the public site: the name, the pages and the button to join this week's run. */
export function SiteHeader() {
  const pathname = usePathname();
  const isCurrentPage = (href: string) => (href === "/" ? pathname === "/" : pathname === href);

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 w-full max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-5 py-2 md:min-h-[76px] md:px-10">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 font-heading text-xl uppercase tracking-tight"
          aria-label="Sidequest, go to the home page"
        >
          <Image
            src="/logo-mark-black.png"
            alt=""
            width={588}
            height={426}
            priority
            className="h-8 w-auto dark:hidden"
          />
          <Image
            src="/logo-mark-white.png"
            alt=""
            width={588}
            height={426}
            priority
            className="hidden h-8 w-auto dark:block"
          />
          Sidequest©
        </Link>
        <div className="flex items-center gap-1 md:gap-2">
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAVIGATION_ITEMS.map((item) => {
              const isCurrent = isCurrentPage(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={joinClassNames(
                    "inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-[15px] font-medium transition-colors",
                    isCurrent
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <ThemeToggle className="min-h-11 min-w-11 rounded-full" />
          <Button renderAsChild size="small" className="hidden md:inline-flex">
            <Link href="/weekly-run#join">Join this Sunday</Link>
          </Button>
          <MobileNavigationDrawer items={NAVIGATION_ITEMS} isCurrentPage={isCurrentPage} />
        </div>
      </div>
    </header>
  );
}
