import { NextResponse } from "next/server";
import { google } from "googleapis";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
  getCredByEmail,
} from "@/app/api/google/utils/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log(body)
    let email: string | null = null;

    // Try getting signed-in user email
    try {
      email = await requireUserEmailFromCookie();
    } catch {
      // fallback
    }

    // Fallback email if userId provided
    if (!email && body.userId) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.userId)) {
        const creds = await getCredByEmail(body.userId);
        email = creds?.email || null;
      } else {
        email = body.userId;
      }
      console.log("Using fallback email:", email);
    }

    if (!email) {
      throw new Error(
        "Not signed in. Missing iris-user cookie or userId."
      );
    }

    const auth = await getAuthedClientForEmail(email);

    // Google Sheets & Drive clients
    const sheets = google.sheets({ version: "v4", auth });
    const drive = google.drive({ version: "v3", auth });

    // Parameters from request
    const { title, name, headers = [], file } = body;

    // Determine sheet name
    let sheetname: string;

    if (file?.name) {
      sheetname = file.name; // use file's name if uploading
    } else if (name) {
      sheetname = name;      // use 'name' if provided
    } else if (title) {
      sheetname = title;     // fallback to 'title'
    } else {
      sheetname = "untitled"; // default
    }




    let spreadsheetId: string;
    let spreadsheetUrl: string;

    if (file) {
      // Upload existing XLSX/CSV file
      const { data } = await drive.files.create({
        requestBody: {
          name: sheetname, 
          mimeType: "application/vnd.google-apps.spreadsheet",
        },
        media: {
          mimeType:
            file.type || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          body: Buffer.from(file.data, "base64"),
        },
        fields: "id, name, webViewLink",
      });

      spreadsheetId = data.id!;
      spreadsheetUrl = data.webViewLink!;
    } else {
      // Create a new sheet from scratch
      const { data: created } = await sheets.spreadsheets.create({
        requestBody: {
          properties: { title: sheetname }, // ✅ use dynamic sheetname
        },
      });
      spreadsheetId = created.spreadsheetId!;
      spreadsheetUrl = created.spreadsheetUrl!;
    }


    return NextResponse.json({
      success: true,
      message: file ? "File uploaded successfully" : "Sheet created successfully",
      data: {
        spreadsheetId,
        spreadsheetUrl,
      },
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error("google_sheets_create_or_upload error:", err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
