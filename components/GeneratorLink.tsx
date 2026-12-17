"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { analyticsEvents, trackEvent, type GeneratorEntry } from "@/lib/analytics-events";

/**
 * A link into the free policy generator that records where the click came
 * from (`generator_cta_click`, param `entry`). Server components cannot attach
 * a click handler, so the tracking lives in this small client island; the
 * link itself, its href and its classes are unchanged.
 */
export function GeneratorLink({ entry, href, className, children }: {
  entry: GeneratorEntry;
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => { trackEvent(analyticsEvents.generatorCtaClick, { entry }); }}
    >
      {children}
    </Link>
  );
}
