"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Ellipsis,
  Images,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Scale,
  Settings,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { logOut } from "@/features/authentication/api/authentication-api";
import {
  CURRENT_USER_QUERY_KEY,
  useCurrentUser,
} from "@/features/authentication/hooks/use-current-user";
import { useNewMessageCount } from "@/features/contact-messages/hooks/use-contact-messages";
import { Dialog } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { joinClassNames } from "@/lib/class-names";

interface NavigationItem {
  label: string;
  href: string;
  Icon: LucideIcon;
  /** The dashboard home is only active on its own address, not on every admin screen. */
  matchExactly?: boolean;
  /** Shown in the bottom bar on a phone. The other items sit behind the "More" button. */
  isPrimaryOnPhone?: boolean;
}

const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    label: "Dashboard",
    href: "/admin",
    Icon: LayoutDashboard,
    matchExactly: true,
    isPrimaryOnPhone: true,
  },
  { label: "Weekly runs", href: "/admin/runs", Icon: CalendarDays, isPrimaryOnPhone: true },
  { label: "Messages", href: "/admin/messages", Icon: MessageSquare, isPrimaryOnPhone: true },
  { label: "Hero slides", href: "/admin/hero-slides", Icon: SlidersHorizontal },
  { label: "Gallery", href: "/admin/gallery", Icon: Images, isPrimaryOnPhone: true },
  { label: "Legal pages", href: "/admin/legal-pages", Icon: Scale },
  { label: "User management", href: "/admin/users", Icon: Users },
  { label: "Settings", href: "/admin/settings", Icon: Settings },
];

const itemStyles =
  "flex min-h-11 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-(--radius-input) px-2 text-xs font-semibold transition-colors md:flex-none md:flex-row md:justify-start md:gap-3 md:px-3 md:text-[15px]";

const activeStyles = "bg-soft-surface text-foreground";
const inactiveStyles = "text-muted-foreground hover:bg-soft-surface hover:text-foreground";

function isItemActive(item: NavigationItem, pathname: string): boolean {
  return item.matchExactly ? pathname === item.href : pathname.startsWith(item.href);
}

/** The number of unread messages, shown next to the Messages item. */
function NewMessagesBadge({ item, count }: { item: NavigationItem; count: number | undefined }) {
  if (item.href !== "/admin/messages" || !count) {
    return null;
  }
  return (
    <span
      aria-label={`${count} new`}
      className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-white md:ml-auto"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * The frame around every dashboard screen. On a desktop the navigation is a 248 px sidebar. On a
 * phone it is a bar at the bottom of the screen.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const { data: newMessageCount } = useNewMessageCount();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const signOut = async () => {
    try {
      await logOut();
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
      toast.info("You are signed out.");
      router.replace("/admin/log-in");
    } catch {
      toast.error("We could not sign you out. Please try again.");
    }
  };

  return (
    <div className="min-h-dvh md:pl-62">
      <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-2 py-1 md:inset-y-0 md:right-auto md:flex md:w-62 md:flex-col md:border-t-0 md:border-r md:p-4">
        <p className="hidden px-3 py-4 font-heading text-xl uppercase md:block">Sidequest</p>
        <nav aria-label="Dashboard" className="flex gap-1 md:flex-1 md:flex-col">
          {NAVIGATION_ITEMS.map((item) => {
            const isActive = isItemActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={joinClassNames(
                  itemStyles,
                  item.isPrimaryOnPhone ? "" : "max-md:hidden",
                  isActive ? activeStyles : inactiveStyles,
                )}
              >
                <item.Icon aria-hidden="true" className="size-5" />
                {item.label}
                <NewMessagesBadge item={item} count={newMessageCount} />
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setIsMoreMenuOpen(true)}
            className={joinClassNames(itemStyles, inactiveStyles, "md:hidden")}
          >
            <Ellipsis aria-hidden="true" className="size-5" />
            More
          </button>
          <ThemeToggle
            showLabel
            className={joinClassNames(
              itemStyles,
              inactiveStyles,
              "max-md:hidden md:mt-auto md:justify-start",
            )}
          />
          <button
            type="button"
            onClick={signOut}
            className={joinClassNames(itemStyles, inactiveStyles, "max-md:hidden")}
          >
            <LogOut aria-hidden="true" className="size-5" />
            Sign out
          </button>
        </nav>
        <p className="hidden truncate px-3 pt-3 text-sm text-muted-foreground md:block">
          {currentUser?.displayName}
        </p>
      </aside>
      {isMoreMenuOpen ? (
        <Dialog title="More" onClose={() => setIsMoreMenuOpen(false)}>
          <nav aria-label="More screens" className="mt-4 flex flex-col gap-1">
            {NAVIGATION_ITEMS.filter((item) => !item.isPrimaryOnPhone).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isItemActive(item, pathname) ? "page" : undefined}
                onClick={() => setIsMoreMenuOpen(false)}
                className={joinClassNames(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-(--radius-input) px-3 font-semibold",
                  isItemActive(item, pathname) ? activeStyles : inactiveStyles,
                )}
              >
                <item.Icon aria-hidden="true" className="size-5" />
                {item.label}
              </Link>
            ))}
            <ThemeToggle
              showLabel
              className={joinClassNames(
                "min-h-12 justify-start rounded-(--radius-input) px-3 font-semibold",
                inactiveStyles,
              )}
            />
            <button
              type="button"
              onClick={signOut}
              className={joinClassNames(
                "flex min-h-12 cursor-pointer items-center gap-3 rounded-(--radius-input) px-3 font-semibold",
                inactiveStyles,
              )}
            >
              <LogOut aria-hidden="true" className="size-5" />
              Sign out
            </button>
          </nav>
        </Dialog>
      ) : null}
      <main key={pathname} className="screen-enter mx-auto w-full max-w-5xl p-4 pb-24 md:p-8">
        {children}
      </main>
    </div>
  );
}
