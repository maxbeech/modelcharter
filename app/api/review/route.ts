import { NextResponse, type NextRequest } from "next/server";
import { reviewDocument } from "@/lib/review/engine";
import { clientIp, hashIp, refundable, releaseReview, reservePublicReview } from "@/lib/review/limits";
import { readUpload, reviewFailure } from "@/lib/review/request";
import { aiConfigured } from "@/lib/ai/llm";
import { ReviewError } from "@/lib/review/types";

// The free agreement checker. No account: the document is read, reviewed and
// returned, and nothing about it is stored. Limited per hashed IP per day.
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    if (!aiConfigured()) throw new ReviewError("not_configured", "The checker is not switched on here yet.");
    const upload = await readUpload(request);
    const reservation = await reservePublicReview(hashIp(clientIp(request.headers)));
    const result = await reviewDocument({ bytes: upload.bytes, text: upload.text }).catch(async (err) => {
      if (refundable(err)) await releaseReview(reservation);
      throw err;
    });
    return NextResponse.json({
      ok: true,
      review: result.review,
      pageCount: result.pageCount,
      unverifiedCount: result.unverifiedCount,
      fileName: upload.fileName,
    });
  } catch (err) {
    return reviewFailure(err, "review-public");
  }
}
