// src/app/api/google/handlers.ts
import { google } from 'googleapis';
import { Readable } from 'stream';
import { createOAuthClient, ensureValidAccessToken, mapGoogleError } from './utils/auth';

/* ========== CALENDAR ========== */
export async function google_calendar_list(userEmail: string, opts?: { timeMin?: string; timeMax?: string; q?: string; maxResults?: number; }) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth });

    const res = await calendar.events.list({
      calendarId: 'primary',
      timeMin: opts?.timeMin || new Date(Date.now() - 7 * 24 * 3600e3).toISOString(),
      timeMax: opts?.timeMax || new Date(Date.now() + 30 * 24 * 3600e3).toISOString(),
      q: opts?.q,
      maxResults: opts?.maxResults ?? 50,
      singleEvents: true,
      orderBy: 'startTime',
    });
    return { success: true, data: { events: res.data.items ?? [] } };
  } catch (e) {
    return { success: false, message: mapGoogleError(e) };
  }
}

export async function google_calendar_create(
  userEmail: string,
  evt: {
    summary: string;
    description?: string;
    location?: string;
    start: string;   // ISO STRING
    end: string;     // ISO STRING
    attendees?: { email: string }[];
  }
) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient();
    auth.setCredentials(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    console.log("🚨 FINAL EVENT SENT TO GOOGLE:", {
      start: evt.start,
      end: evt.end,
    });

    const res = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: evt.summary,
        description: evt.description,
        location: evt.location,
        start: {
          dateTime: evt.start,
          timeZone: "Asia/Karachi",
        },
        end: {
          dateTime: evt.end,
          timeZone: "Asia/Karachi",
        },
        attendees: evt.attendees,
      },
      sendUpdates: "all",
    });

    return { success: true, data: { event: res.data } };
  } catch (e) {
    return { success: false, message: mapGoogleError(e) };
  }
}


export async function google_calendar_update(userEmail: string, eventId: string, patch: Partial<{ summary: string; description: string; location: string; start: string; end: string; attendees: { email: string }[]; }>) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth });
    const res = await calendar.events.patch({
      calendarId: 'primary',
      eventId,
      requestBody: {
        ...(patch.summary ? { summary: patch.summary } : {}),
        ...(patch.description ? { description: patch.description } : {}),
        ...(patch.location ? { location: patch.location } : {}),
        ...(patch.start ? { start: { dateTime: patch.start } } : {}),
        ...(patch.end ? { end: { dateTime: patch.end } } : {}),
        ...(patch.attendees ? { attendees: patch.attendees } : {}),
      },
    });
    return { success: true, data: { event: res.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_calendar_delete(userEmail: string, eventId: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth });
    await calendar.events.delete({ calendarId: 'primary', eventId });
    return { success: true, message: 'Event deleted' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_calendar_find_availability(userEmail: string, hoursAhead = 8) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth });

    const now = new Date();
    const end = new Date(now.getTime() + hoursAhead*3600e3);
    const res = await calendar.events.list({
      calendarId: 'primary',
      timeMin: now.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });

    const busy = (res.data.items ?? []).map(evt => {
      const s = new Date(evt.start?.dateTime ?? evt.start?.date ?? now).getTime();
      const e = new Date(evt.end?.dateTime ?? evt.end?.date ?? s + 30*60e3).getTime();
      return [s, e] as [number, number];
    }).sort((a,b)=>a[0]-b[0]);

    const slots: { start: string; end: string }[] = [];
    let cursor = now.getTime();
    while (cursor + 30*60e3 <= end.getTime()) {
      const slotEnd = cursor + 30*60e3;
      const conflict = busy.some(([bs, be]) => !(slotEnd <= bs || cursor >= be));
      if (!conflict) slots.push({ start: new Date(cursor).toISOString(), end: new Date(slotEnd).toISOString() });
      cursor = slotEnd;
    }
    return { success: true, data: { slots } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

/* ========== DRIVE ========== */
export async function google_drive_search(userEmail: string, query: string, pageSize = 50) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });

    const res = await drive.files.list({
      q: `trashed = false and name contains '${query.replace(/'/g,"\\'")}'`,
      pageSize,
      fields: 'files(id,name,mimeType,modifiedTime,webViewLink,parents)',
      orderBy: 'modifiedTime desc',
    });
    return { success: true, data: { files: res.data.files ?? [] } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_drive_list(userEmail: string, folderId?: string, pageSize = 100) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });

    const q = folderId ? `'${folderId}' in parents and trashed = false` : `trashed = false`;
    const res = await drive.files.list({
      q, pageSize,
      fields: 'files(id,name,mimeType,modifiedTime,webViewLink,parents)',
      orderBy: 'modifiedTime desc',
    });
    return { success: true, data: { files: res.data.files ?? [] } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_drive_upload(userEmail: string, params: { name: string; mimeType: string; contentBase64: string; parentId?: string; }) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });

    const buffer = Buffer.from(params.contentBase64, 'base64');
    const fileStream = Readable.from(buffer);

    const res = await drive.files.create({
      requestBody: { name: params.name, mimeType: params.mimeType, parents: params.parentId ? [params.parentId] : undefined },
      media: { mimeType: params.mimeType, body: fileStream },
      fields: 'id,name,webViewLink,parents',
    });
    return { success: true, data: { file: res.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_drive_create_folder(userEmail: string, name: string, parentId?: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });
    const res = await drive.files.create({
      requestBody: { name, mimeType: 'application/vnd.google-apps.folder', parents: parentId ? [parentId] : undefined },
      fields: 'id,name,webViewLink,parents',
    });
    return { success: true, data: { folder: res.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_drive_share(userEmail: string, fileId: string, email: string, role: 'reader'|'writer'|'commenter'='reader') {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });

    await drive.permissions.create({
      fileId,
      requestBody: { type: 'user', role, emailAddress: email },
      sendNotificationEmail: false,
    });
    const meta = await drive.files.get({ fileId, fields: 'id,name,webViewLink' });
    return { success: true, data: { file: meta.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_drive_get_file(userEmail: string, fileId: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });

    const meta = await drive.files.get({ fileId, fields: 'id,name,mimeType,webViewLink,modifiedTime,size' });
    let contentBase64: string | null = null;

    if (meta.data.mimeType && !meta.data.mimeType.startsWith('application/vnd.google-apps')) {
      const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
      contentBase64 = Buffer.from(res.data as ArrayBuffer).toString('base64');
    }
    return { success: true, data: { meta: meta.data, contentBase64 } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_drive_delete(userEmail: string, fileId: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });
    await drive.files.delete({ fileId });
    return { success: true, message: 'File deleted' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

/* ========== DOCS ========== */
export async function google_docs_create(userEmail: string, title: string, content?: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const drive = google.drive({ version: 'v3', auth });
    const docs = google.docs({ version: 'v1', auth });

    const file = await drive.files.create({
      requestBody: { name: title, mimeType: 'application/vnd.google-apps.document' },
      fields: 'id,name,webViewLink',
    });

    if (content) {
      await docs.documents.batchUpdate({
        documentId: file.data.id!,
        requestBody: { requests: [{ insertText: { text: content, endOfSegmentLocation: {} } }] },
      });
    }
    return { success: true, data: { doc: file.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_docs_read(userEmail: string, docId: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const docs = google.docs({ version: 'v1', auth });
    const res = await docs.documents.get({ documentId: docId });
    const body = res.data.body?.content ?? [];
    const text = body.flatMap((c: any) => c.paragraph?.elements ?? [])
      .map((el: any) => el.textRun?.content ?? '')
      .join('');
    return { success: true, data: { text, raw: res.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_docs_update(userEmail: string, docId: string, content: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const docs = google.docs({ version: 'v1', auth });
    await docs.documents.batchUpdate({
      documentId: docId,
      requestBody: { requests: [{ insertText: { text: content, endOfSegmentLocation: {} } }] },
    });
    return { success: true, message: 'Content inserted' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_docs_append(userEmail: string, docId: string, content: string) {
  return google_docs_update(userEmail, docId, `\n${content}`);
}

export async function google_docs_search(
  userEmail: string,
  docId: string,
  query: string
) {
  const res = await google_docs_read(userEmail, docId);

  if (!res.success || !res.data?.text) {
    return {
      success: false,
      message: res.message || "Failed to read document content",
      data: { found: false, index: -1 },
    };
  }

  const idx = res.data.text.toLowerCase().indexOf(query.toLowerCase());

  return {
    success: true,
    data: {
      found: idx >= 0,
      index: idx,
    },
  };
}


/* ========== SHEETS ========== */
export async function google_sheets_create(userEmail: string, title: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const sheets = google.sheets({ version: 'v4', auth });
    const res = await sheets.spreadsheets.create({
      requestBody: { properties: { title } },
      fields: 'spreadsheetId,properties/title',
    });
    return { success: true, data: { sheet: res.data } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_sheets_read(userEmail: string, spreadsheetId: string, range: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const sheets = google.sheets({ version: 'v4', auth });
    const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });
    return { success: true, data: { values: res.data.values ?? [] } };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_sheets_update(userEmail: string, spreadsheetId: string, range: string, values: any[][]) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const sheets = google.sheets({ version: 'v4', auth });
    await sheets.spreadsheets.values.update({
      spreadsheetId, range, valueInputOption: 'RAW', requestBody: { values },
    });
    return { success: true, message: 'Cells updated' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_sheets_append(userEmail: string, spreadsheetId: string, range: string, values: any[][]) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const sheets = google.sheets({ version: 'v4', auth });
    await sheets.spreadsheets.values.append({
      spreadsheetId, range, valueInputOption: 'USER_ENTERED', requestBody: { values },
    });
    return { success: true, message: 'Rows appended' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_sheets_create_sheet(userEmail: string, spreadsheetId: string, title: string) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const sheets = google.sheets({ version: 'v4', auth });
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ addSheet: { properties: { title } } }] },
    });
    return { success: true, message: 'Sheet (tab) created' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_sheets_format(userEmail: string, spreadsheetId: string, sheetId: number) {
  try {
    const tokens = await ensureValidAccessToken(userEmail);
    const auth = createOAuthClient(); auth.setCredentials(tokens);
    const sheets = google.sheets({ version: 'v4', auth });
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{
          repeatCell: {
            range: { sheetId },
            cell: { userEnteredFormat: { textFormat: { bold: true } } },
            fields: 'userEnteredFormat.textFormat.bold',
          }
        }]
      }
    });
    return { success: true, message: 'Format applied' };
  } catch (e) { return { success: false, message: mapGoogleError(e) }; }
}

export async function google_sheets_formula(userEmail: string, spreadsheetId: string, range: string, formula: string) {
  return google_sheets_update(userEmail, spreadsheetId, range, [[`=${formula}`]]);
}
