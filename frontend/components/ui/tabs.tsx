"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ReactNode } from "react";

interface TabsProps {
  /** A label for screen readers, such as "Run sections". */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  tabs: ReadonlyArray<{ value: string; label: string; content: ReactNode }>;
}

/** Tabs with arrow-key support. Only the open tab's content is rendered. */
export function Tabs({ label, value, onValueChange, tabs }: TabsProps) {
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange} className="flex flex-col gap-6">
      <TabsPrimitive.List aria-label={label} className="flex gap-1 border-b border-border">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className="min-h-11 cursor-pointer border-b-2 border-transparent px-4 text-[15px] font-semibold text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-accent data-[state=active]:text-foreground"
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content key={tab.value} value={tab.value} className="screen-enter">
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
