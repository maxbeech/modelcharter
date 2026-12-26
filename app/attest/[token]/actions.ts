"use server";

import { revalidatePath } from "next/cache";
import { signAttestation } from "@/lib/attest";
import { captureServerError } from "@/lib/observability";
import type { ActionResult } from "@/lib/analytics-events";

/**
 * Records a staff acknowledgement. Returns a result the browser turns into
 * `attestation_signed` or `attestation_submit_failed` (with a reason code), so a
 * stalled sign-off is visible in GA as well as in Sentry. Nothing free text is
 * returned: the name and email are never echoed back to analytics.
 */
export async function actionSign(formData: FormData): Promise<ActionResult> {
  const token = String(formData.get("token") ?? "");
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  let recorded: boolean;
  try {
    recorded = await signAttestation(token, name, email);
  } catch (error) {
    captureServerError(error, { scope: "attestation_sign" });
    return { ok: false, reason: "request_failed" };
  }
  if (!recorded) return { ok: false, reason: "not_recorded" };
  revalidatePath(`/attest/${token}`);
  return { ok: true };
}
