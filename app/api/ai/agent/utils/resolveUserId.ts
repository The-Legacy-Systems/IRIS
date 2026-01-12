// src/app/api/utils/resolveUserId.ts
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";

/**
 * Resolves a user's UUID from their email.
 * Steps:
 * 1️⃣ If already UUID → return directly.
 * 2️⃣ Lookup in google_users by email → get id.
 * 3️⃣ Verify that id exists in pipedrive_tokens (ensures linked token exists).
 * 4️⃣ Fallback to users if google_users fails.
 */
export async function resolveUserId(userId: string): Promise<string> {
  const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  // 1️⃣ UUID already
  if (UUID_REGEX.test(userId)) {
    return userId;
  }

  // 2️⃣ google_users lookup
  const { data: googleUser } = await supabaseAdmin
    .from("google_users")
    .select("id")
    .eq("email", userId)
    .maybeSingle();

  if (googleUser?.id) {
    const { data: token } = await supabaseAdmin
      .from("pipedrive_tokens")
      .select("id")
      .eq("user_id", googleUser.id)
      .maybeSingle();

    if (!token?.id) {
      throw new Error("Pipedrive not connected for this user");
    }

    return googleUser.id;
  }

  // 3️⃣ fallback → main users table
  const { data: appUser } = await supabaseAdmin
    .from("google_users") // 🔥 change if table name differs
    .select("id")
    .eq("email", userId)
    .maybeSingle();

  if (appUser?.id) {
    const { data: token } = await supabaseAdmin
      .from("pipedrive_tokens")
      .select("id")
      .eq("user_id", appUser.id)
      .maybeSingle();

    if (!token?.id) {
      throw new Error("Pipedrive not connected for this user");
    }

    return appUser.id;
  }

  throw new Error("Failed to resolve userId from email");
}
