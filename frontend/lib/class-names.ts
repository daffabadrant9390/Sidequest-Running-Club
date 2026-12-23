import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names and lets the last Tailwind class win when two clash. */
export function joinClassNames(...classValues: ClassValue[]): string {
  return twMerge(clsx(classValues));
}
