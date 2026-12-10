import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureOrg } from "@/lib/workspace";
import { addDocument } from "@/lib/vendors";
import { readUpload, reviewFailure } from "@/lib/review/request";
import { aiConfigured } from "@/lib/ai/llm";
import { ReviewError } from "@/lib/review/types";

// Review a document and file it under one of the org's vendors. A route rather
// than a server action because server actions cap request bodies at 1 MB.
export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out", message: "Log in again to upload." }, { status: 401 });
  try {
    if (!aiConfigured()) throw new ReviewError("not_configured", "Document review is not switched on here yet.");
    const org = await ensureOrg();
    if (!org) throw new ReviewError("reader_failed", "Your workspace could not be loaded. Refresh and try again.");
    const { id } = await params;
    const upload = await readUpload(request);
    const documentId = await addDocument(org, id, upload);
    return NextResponse.json({ ok: true, documentId });
  } catch (err) {
    return reviewFailure(err, "review-workspace");
  }
}
