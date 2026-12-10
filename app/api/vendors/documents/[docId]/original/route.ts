import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { originalUrl } from "@/lib/vendors";

// Open the stored original of a reviewed document. The row is read as the
// signed-in user, so RLS decides whether they may see it; the file link is
// signed for five minutes and never cached.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ docId: string }> }) {
  const { docId } = await params;
  if (!(await getSession())) return NextResponse.redirect(new URL("/login", request.url));
  if (!/^[0-9a-f-]{36}$/.test(docId)) return new NextResponse("Not found", { status: 404 });
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("vendor_documents").select("storage_path").eq("id", docId).maybeSingle();
  const path = data?.storage_path as string | null | undefined;
  if (!path) return new NextResponse("The original of this document was not stored.", { status: 404 });
  const url = await originalUrl(path);
  if (!url) return new NextResponse("Could not open the original. Try again.", { status: 502 });
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store" } });
}
