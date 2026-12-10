"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { analyticsEvents, captureJourneyFailure, trackEvent, trackFailure } from "@/lib/analytics-events";
import { todayIso } from "@/lib/review/deadlines";
import type { Review } from "@/lib/review/types";
import { btn } from "@/components/ui";
import { ReviewReport } from "./ReviewReport";

// Upload a PDF (or paste the text) and get it reviewed. Two homes:
//   mode "public": the free checker; the result shows right here.
//   mode "vendor": files the document under a vendor and refreshes the page.
// Both talk to routes that answer { ok, ... } or { ok: false, code, message },
// so every failure reaches the person as a plain sentence.

type Props =
  | { mode: "public"; signupHref: string }
  | { mode: "vendor"; vendorId: string };

interface PublicResult { review: Review; pageCount: number; unverifiedCount: number; fileName: string }

const MAX_MB = 15;

export function AgreementUploader(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"file" | "text">("file");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  const success = props.mode === "public" ? analyticsEvents.agreementChecked : analyticsEvents.documentReviewed;
  const failed = props.mode === "public" ? analyticsEvents.agreementCheckFailed : analyticsEvents.documentReviewFailed;

  function pick(f: File | undefined | null) {
    setError(null);
    if (!f) return;
    if (f.type && f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("That is not a PDF. Upload the agreement as a PDF, or paste its text instead.");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`That file is over ${MAX_MB} MB. Upload the agreement itself rather than a bundle.`);
      return;
    }
    setFile(f);
  }

  const ready = tab === "file" ? Boolean(file) : text.trim().length >= 200;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setElapsed(0);
    setBusy(true);
    setError(null);
    setResult(null);
    const body = new FormData();
    if (tab === "file" && file) body.set("file", file);
    else body.set("text", text);
    const url = props.mode === "public" ? "/api/review" : `/api/vendors/${props.vendorId}/documents`;
    try {
      const res = await fetch(url, { method: "POST", body });
      const data = await res.json().catch(() => null);
      if (!data?.ok) {
        const code = typeof data?.code === "string" ? data.code : `http_${res.status}`;
        trackFailure(failed, code);
        setError(data?.message ?? "Something went wrong reading that document. Try again.");
        return;
      }
      trackEvent(success, { kind: data.review?.kind ?? data.kind ?? "unknown" });
      if (props.mode === "public") {
        setResult({ review: data.review, pageCount: data.pageCount, unverifiedCount: data.unverifiedCount, fileName: data.fileName });
      } else {
        setFile(null);
        setText("");
        router.refresh();
      }
    } catch (err) {
      captureJourneyFailure(err, failed);
      trackFailure(failed, "request_failed");
      setError("We lost the connection while reading the document. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-40px_rgba(21,32,26,0.5)]">
        <div role="tablist" aria-label="How to add the agreement" className="flex gap-1 rounded-xl bg-paper p-1">
          {(["file", "text"] as const).map((t) => (
            <button
              key={t} type="button" role="tab" aria-selected={tab === t} disabled={busy}
              onClick={() => { setTab(t); setError(null); }}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all ${tab === t ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}
            >
              {t === "file" ? "Upload a PDF" : "Paste the text"}
            </button>
          ))}
        </div>

        <div className="p-3 sm:p-4">
          {tab === "file" ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
              onClick={() => !busy && inputRef.current?.click()}
              className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${dragging ? "border-brand-400 bg-brand-50" : "border-line-strong hover:border-brand-300 hover:bg-paper/60"}`}
            >
              <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="Agreement PDF" onChange={(e) => pick(e.target.files?.[0])} />
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-700">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M12 16V4m0 0L7 9m5-5l5 5M5 20h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              {file ? (
                <p className="mt-3 text-sm font-semibold text-ink">{file.name} <span className="font-normal text-ink-faint">· {(file.size / 1024 / 1024).toFixed(1)} MB</span></p>
              ) : (
                <p className="mt-3 text-sm font-semibold text-ink">Drop a PDF here, or click to choose one</p>
              )}
              <p className="mt-1 text-xs text-ink-faint">A text-based PDF up to {MAX_MB} MB and 80 pages. Scanned images cannot be read yet.</p>
            </div>
          ) : (
            <div>
              <label htmlFor="agreement-text" className="sr-only">Agreement text</label>
              <textarea
                id="agreement-text" value={text} onChange={(e) => setText(e.target.value)} disabled={busy} rows={9}
                placeholder="Paste the full agreement here, including any order form or exhibits."
                className="w-full resize-y rounded-xl border border-line-strong bg-white px-4 py-3 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-brand-400"
              />
              <p className="mt-1 text-xs text-ink-faint">{text.trim().length < 200 ? (text.trim() ? `Paste the whole agreement. ${200 - text.trim().length} more characters needed.` : "Paste the whole agreement, not just one clause.") : `${text.trim().split(/\s+/).length.toLocaleString()} words`}</p>
            </div>
          )}

          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-inset ring-red-200">{error}</p>}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-faint">
              {props.mode === "public" ? "Nothing is stored. The document is read once and discarded." : "The original is stored privately in your workspace."}
            </p>
            <button type="submit" disabled={!ready || busy} className={btn("primary")}>
              {busy ? "Reading" : props.mode === "public" ? "Check this agreement" : "Review and file it"}
            </button>
          </div>

          {busy && (
            <div className="mt-4 rise-in" aria-live="polite">
              <div className="h-1 overflow-hidden rounded-full bg-brand-50">
                <div className="h-full w-1/3 animate-[mc-progress_1.4s_ease-in-out_infinite] rounded-full bg-brand-500" />
              </div>
              <p className="mt-2 text-xs text-ink-soft">
                Reading every clause and checking each quote against the document. This usually takes under two minutes ({elapsed}s so far).
              </p>
            </div>
          )}
        </div>
      </form>

      {result && props.mode === "public" && (
        <div ref={resultRef} className="mt-10 scroll-mt-24 rise-in">
          <ReviewReport review={result.review} pageCount={result.pageCount} unverifiedCount={result.unverifiedCount} today={todayIso()} />
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-display text-xl font-semibold">Keep this, and get told before the deadline.</p>
              <p className="mt-1 text-sm text-brand-100">File it under the vendor and we&apos;ll email you 30 and 7 days before you need to act.</p>
            </div>
            <Link href={props.signupHref} className="shrink-0 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50">Start a free vendor file</Link>
          </div>
        </div>
      )}
    </div>
  );
}
