"use client";

import { useEffect, type ReactNode } from "react";

// Remounts on every navigation. The first page of a visit gets the longer entrance, later ones a
// short fade (see .page-load and .page-route in globals.css). The wrapper adds no box.
let firstPage = true;

export default function Template({ children }: { children: ReactNode }) {
  const entrance = firstPage ? "page-load" : "page-route";
  useEffect(() => {
    firstPage = false;
  }, []);
  return <div className={`page ${entrance}`}>{children}</div>;
}
