// src/app/api/google/sheets/create-sheet/route.ts
import { NextResponse } from "next/server";
import { google } from "googleapis";
import {
  getAuthedClientForEmail,
  getCredByEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
  ensureValidAccessToken,
} from "@/app/api/google/utils/auth";

export async function POST(req: Request) {

  const body = await req.json();
  const { userId, title = "Untitled Sheet", headers = [] } = body;

  try {
    console.log(" [Sheets API] Incoming request to create Google Sheet");

    const creds = await getCredByEmail(userId);
    const email = creds?.email || (await requireUserEmailFromCookie());
    console.log(" Using email:", email);

    
    await ensureValidAccessToken(email);

    let auth = await getAuthedClientForEmail(email);
    const sheets = google.sheets({ version: "v4", auth });

    console.log(` Creating new Google Sheet titled: "${title}"`);
    const { data } = await sheets.spreadsheets.create({
      requestBody: { properties: { title } },
    });

    const spreadsheetId = data.spreadsheetId ?? "";
    if (!spreadsheetId) throw new Error("Spreadsheet ID not returned from Google.");

    if (headers.length > 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: "A1",
        valueInputOption: "RAW",
        requestBody: { values: [headers] },
      });
    }

    return NextResponse.json({ success: true, data });

  } catch (e: any) {
    
    if (e?.code === 401 || e?.response?.status === 401) {
      console.log(" [Sheets API] Token invalid — attempting auto refresh...");
      try {
        const creds = await getCredByEmail(userId);
        const email = creds?.email || (await requireUserEmailFromCookie());
        await ensureValidAccessToken(email);

        const auth2 = await getAuthedClientForEmail(email);
        const sheets2 = google.sheets({ version: "v4", auth: auth2 });

        const { data: retryData } = await sheets2.spreadsheets.create({
          requestBody: { properties: { title } },
        });

        console.log(" [Sheets API] Retried successfully after refresh");
        return NextResponse.json({ success: true, data: retryData });
      } catch (retryErr: any) {
        const mapped = mapGoogleError(retryErr);
        console.error(" [Sheets API Retry Failed]", mapped.message);
        return NextResponse.json(
          { success: false, message: mapped.message },
          { status: mapped.status }
        );
      }
    }

    const err = mapGoogleError(e);
    console.error(" [Sheets API Error]", err.message);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status }
    );
  }
}
