"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { joinClassNames } from "@/lib/class-names";

interface MobileNavigationDrawerProps {
  items: ReadonlyArray<{ label: string; href: string }>;
  isCurrentPage: (href: string) => boolean;
}

/**
 * The menu of the public site on a phone: a hamburger button that opens a drawer sliding in from
 * the right. The drawer traps the keyboard focus, closes on Escape, on a tap outside and when a page
 * is chosen. Its motion is in globals.css and turns into a plain fade for people who prefer less motion.
 */
export function MobileNavigationDrawer({ items, isCurrentPage }: MobileNavigationDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const closeDrawer = () => setIsOpen(false);

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-soft-surface md:hidden"
        >
          <Menu aria-hidden="true" className="size-6" />
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="drawer-overlay fixed inset-0 z-40 bg-black/60 md:hidden" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="drawer-panel fixed inset-y-0 right-0 z-50 flex w-[min(20rem,85vw)] flex-col border-l border-border bg-background p-5 text-foreground shadow-2xl md:hidden"
        >
          <div className="flex items-center justify-between">
            <DialogPrimitive.Title className="font-heading text-xl uppercase">
              Menu
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Close menu"
              className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-soft-surface"
            >
              <X aria-hidden="true" className="size-6" />
            </DialogPrimitive.Close>
          </div>
          <nav aria-label="Menu" className="mt-6 flex flex-col gap-1">
            {items.map((item, index) => {
              const isCurrent = isCurrentPage(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeDrawer}
                  aria-current={isCurrent ? "page" : undefined}
                  style={{ "--item-index": index } as React.CSSProperties}
                  className={joinClassNames(
                    "drawer-item flex min-h-12 cursor-pointer items-center rounded-full px-5 text-lg font-semibold transition-colors",
                    isCurrent
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-soft-surface hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div
            className="drawer-item mt-auto pt-6"
            style={{ "--item-index": items.length } as React.CSSProperties}
          >
            <Button renderAsChild className="w-full">
              <Link href="/weekly-run#join" onClick={closeDrawer}>
                Join this Sunday
              </Link>
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
