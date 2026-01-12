import { NextRequest,NextResponse } from "next/server";
import { google } from "googleapis";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  getCredByEmail,
  ensureValidAccessToken,
  requireUserEmailFromCookie,
} from "@/app/api/google/utils/auth";
import { supabase } from "@/app/lib/supabaseClient";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title = "Untitled Document", content, userId } = body;

    /* =============================
       1️⃣ RESOLVE USER EMAIL
    ============================== */
    let email: string | null = null;

    try {
       const userId = req.nextUrl.searchParams.get("userId") || undefined;
              
                  if (!userId) {
                    email = await requireUserEmailFromCookie();
                  } else {
                    const { data, error } = await supabase
                      .from("google_users")
                      .select("email")
                      .eq("id", userId)
                      .limit(1)
                      .single();
              
                    if (error) throw new Error(error.message);
                    if (!data?.email) throw new Error("No email found for this userId.");
              
                    email = data.email;
                  }
    } catch {
      console.warn("⚠️ No iris-user cookie found");
    }

    if (!email && userId) {
      email = userId;
      console.log("📧 Using email from SmartAI agent:", email);
    }

    if (!email) {
      const creds = await getCredByEmail(userId);
      if (creds?.email) {
        email = creds.email;
        console.log("📧 Found email from DB:", email);
      }
    }

    if (!email) {
      throw new Error("Not signed in. Missing user email.");
    }

    /* =============================
       2️⃣ AUTH SETUP
    ============================== */
    const creds = await getCredByEmail(email);
    if (!creds) {
      throw new Error(`No Google credentials found for ${email}`);
    }

    await ensureValidAccessToken(email);

    const oauth2 = await getAuthedClientForEmail(email);
    const docs = google.docs({ version: "v1", auth: oauth2 });

    /* =============================
       3️⃣ CREATE DOCUMENT
    ============================== */
    const { data: created } = await docs.documents.create({
      requestBody: { title },
    });

    /* =============================
       4️⃣ OPTIONAL CONTENT
    ============================== */
    if (content && content.trim()) {
      await docs.documents.batchUpdate({
        documentId: created.documentId!,
        requestBody: {
          requests: [
            {
              insertText: {
                endOfSegmentLocation: {},
                text: content + "\n",
              },
            },
          ],
        },
      });
    }

    /* =============================
       5️⃣ CLEAN RESPONSE 🔥
    ============================== */
    return NextResponse.json({
      success: true,
      message: "Google Doc created successfully",
      data: {
        id: created.documentId,
        title: created.title,
        url: `https://docs.google.com/document/d/${created.documentId}`,
      },
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error("❌ google_docs_create error:", err);

    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
