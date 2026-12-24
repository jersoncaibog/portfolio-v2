"use client";

import type { ComponentProps } from "react";
import { type Events, track } from "@/lib/analytics";

type Tracked = {
  [E in "contact_clicked" | "project_link_clicked"]: { event: E; details: Events[E] };
}["contact_clicked" | "project_link_clicked"];

// A plain link that reports its click, for use in server components.
export function TrackedLink({ event, details, ...props }: ComponentProps<"a"> & Tracked) {
  return <a {...props} onClick={() => track(event, details as never)} />;
}
