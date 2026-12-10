import "server-only";
import { NextResponse } from "next/server";
import { captureServerError } from "@/lib/observability";
import { MAX_FILE_BYTES } from "./pdf";
import { REVIEW_ERROR_STATUS, ReviewError } from "./types";

// Shared by both review routes: read the multipart body into PDF bytes or
// pasted text, and turn any failure into the same JSON shape
// ({ ok: false, code, message }) the browser knows how to show.

export interface ReviewUpload { bytes?: Uint8Array; text?: string; fileName: string }

export async function readUpload(request: Request): Promise<ReviewUpload> {
  const len = Number(request.headers.get("content-length") ?? "0");
  if (len > MAX_FILE_BYTES + 64_000) throw new ReviewError("too_large", "That file is over 15 MB. Upload the agreement itself rather than a bundle.");
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ReviewError("empty", "Nothing was uploaded. Choose a PDF or paste the text.");
  }
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE_BYTES) throw new ReviewError("too_large", "That file is over 15 MB. Upload the agreement itself rather than a bundle.");
    return { bytes: new Uint8Array(await file.arrayBuffer()), fileName: file.name || "Agreement.pdf" };
  }
  const text = form.get("text");
  if (typeof text === "string" && text.trim()) return { text, fileName: String(form.get("name") ?? "").trim() || "Pasted agreement" };
  throw new ReviewError("empty", "Nothing was uploaded. Choose a PDF or paste the text.");
}

export function reviewFailure(err: unknown, scope: string): NextResponse {
  if (err instanceof ReviewError) {
    return NextResponse.json({ ok: false, code: err.code, message: err.message }, { status: REVIEW_ERROR_STATUS[err.code] });
  }
  captureServerError(err, { scope, stage: "unexpected" });
  return NextResponse.json({ ok: false, code: "reader_failed", message: "Something went wrong reading that document. Try again." }, { status: 500 });
}
