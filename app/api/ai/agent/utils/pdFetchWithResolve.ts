// src/app/api/ai/agent/utils/pdFetchWithResolve.ts
import { pdFetch } from "../../../../lib/pipedriveClient";
import { resolveUserId } from "../../agent/utils/resolveUserId";

/**
 * Wrapper around pdFetch() that resolves email → UUID automatically.
 * Prevents invalid UUID errors and ensures pipedrive_tokens linkage.
 */
export async function pdFetchWithResolve(
  userId: string,
  endpoint: string,
  method = "GET",
  body?: any
) {
  console.log("🧭 [pdFetchWithResolve] Start →", { userId, endpoint, method });

  // ✅ Step 1: Resolve to UUID if userId is an email
  let realUserId = userId;
  const uuidRegex =
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

  if (!uuidRegex.test(userId)) {
    console.log("📧 Resolving email → UUID:", userId);
    try {
      realUserId = await resolveUserId(userId);
      console.log("✅ Resolved UUID:", realUserId);
    } catch (err) {
      console.error("❌ Failed to resolve email to UUID:", err);
      throw new Error(`Failed to resolve userId (${userId}) to UUID`);
    }
  } else {
    console.log("🆔 Using direct UUID:", userId);
  }

  // ✅ Step 2: Execute the real Pipedrive API call
  try {
    const res = await pdFetch(realUserId, endpoint, method, body);
    console.log("📦 [pdFetchWithResolve] Success:", endpoint);
    return res;
  } catch (err: any) {
    console.error("❌ [pdFetchWithResolve] Error:", err.message || err);
    throw err;
  }
}
