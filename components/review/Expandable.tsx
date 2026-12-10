"use client";

import { useState } from "react";
import { btn } from "@/components/ui";

// Shows the top of a long block with a fade, and the rest on request.
export function Expandable({ children, label, collapsedHeight = "30rem" }: { children: React.ReactNode; label: string; collapsedHeight?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-paper p-3 transition-[max-height] duration-500 ease-out sm:p-5" style={{ maxHeight: open ? "none" : collapsedHeight }}>
        {children}
        {!open && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper to-transparent" />}
      </div>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className={`${btn("secondary")} mx-auto mt-6 flex`}>{label}</button>
      )}
    </div>
  );
}
