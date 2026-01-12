import { google, gmail_v1 } from "googleapis";
import { GaxiosResponse } from "gaxios";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";
import {
  GoogleTask,
  DriveFile,
  CalendarEvent,
  GoogleApiError,
} from "../../../types-interfaces/googleTypes";



function isTokenExpiredError(error: unknown): boolean {
  const err = error as GoogleApiError;
  return (
    err?.code === 401 ||
    err?.status === 401 ||
    !!err?.message?.includes("Invalid Credentials")
  );
}

function createOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}



export async function ensureValidAccessToken(userId: string) {
  console.log(" [Google] Checking access token from google_credentials...");

 
  const { data: creds, error } = await supabaseAdmin
    .from("google_credentials")
    .select("access_token, refresh_token, expiry")
    .eq("email", userId)
    .single();

  if (error || !creds) {
    console.error("[Google] No credentials found for user:", userId, error);
    throw new Error("[Google] No credentials found for user");
  }

  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials({
    access_token: creds.access_token,
    refresh_token: creds.refresh_token,
    expiry_date: creds.expiry,
  });

  const now = Date.now();
  const expiry = new Date(creds.expiry).getTime();

  if (now > expiry - 60000) {
    console.log(" [Google] Token expired or near expiry, refreshing...");
    try {
      const refreshed = await oauth2Client.refreshAccessToken();
      const newAccess = refreshed.credentials.access_token;
      const newExpiry = refreshed.credentials.expiry_date;

      await supabaseAdmin
        .from("google_credentials")
        .update({
          access_token: newAccess,
          expiry: newExpiry,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      console.log(" [Google] Token refreshed & stored successfully!");
      creds.access_token = newAccess;
      creds.expiry = newExpiry;
    } catch (refreshError: any) {
      console.error(" [Google] Refresh error:", refreshError);
      throw new Error("Failed to refresh Google access token");
    }
  } else {
    console.log(" [Google] Token still valid");
  }

  return creds;
}



export async function getDriveFiles(userId: string) {
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const drive = google.drive({ version: "v3", auth: oauth2Client });
    const res = await drive.files.list({
      pageSize: 100,
      fields:
        "files(id,name,mimeType,createdTime,modifiedTime,owners(displayName,emailAddress),permissions(role,type),webViewLink)",
      orderBy: "modifiedTime desc",
      q: "trashed = false",
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });

    const files = res.data.files || [];
    const formatted: DriveFile[] = files.map((f) => ({
      id: f.id || "",
      name: f.name || "",
      mimeType: f.mimeType || "",
      createdTime: f.createdTime || "",
      modifiedTime: f.modifiedTime || "",
      owners:
        f.owners?.map((o) => ({
          displayName: o.displayName || "",
          emailAddress: o.emailAddress || "",
        })) || [],
      permissions:
        f.permissions?.map((p) => ({
          role: p.role || "",
          type: p.type || "",
        })) || [],
      webViewLink: f.webViewLink || "",
    }));

    return {
      success: true,
      message: "Drive files fetched successfully",
      data: { files: formatted },
    };
  } catch (err: any) {
    console.error("[Drive Error]", err);
    return {
      success: false,
      message: isTokenExpiredError(err)
        ? "Drive token expired. Please reconnect Google."
        : err.message || "Failed to fetch Drive files",
    };
  }
}



export async function getCalendarEvents(userId: string) {
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });
    const res = await calendar.events.list({
      calendarId: "primary",
      timeMin: new Date().toISOString(),
      maxResults: 10,
      singleEvents: true,
      orderBy: "startTime",
    });

    const events: CalendarEvent[] = (res.data.items || []).map((e) => ({
      id: e.id || "",
      summary: e.summary || "",
      description: e.description || "",
      location: e.location || "",
      start: e.start?.dateTime || e.start?.date || "",
      end: e.end?.dateTime || e.end?.date || "",
      htmlLink: e.htmlLink || "",
    }));

    return { success: true, data: { events }, message: "Calendar events fetched successfully" };
  } catch (err: any) {
    console.error("[Calendar Error]", err);
    return {
      success: false,
      message: isTokenExpiredError(err)
        ? "Calendar token expired. Please reconnect Google."
        : err.message || "Failed to fetch Calendar events",
    };
  }
}



export async function getGoogleTasks(userId: string) {
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const tasks = google.tasks({ version: "v1", auth: oauth2Client });
    const list = await tasks.tasklists.list({ maxResults: 1 });
    const taskListId = list.data.items?.[0]?.id;
    if (!taskListId)
      return { success: true, message: "No task lists found", data: { tasks: [] } };

    const res = await tasks.tasks.list({
      tasklist: taskListId,
      maxResults: 20,
      showCompleted: false,
    });

    const formatted: GoogleTask[] =
      res.data.items?.map((t) => ({
        id: t.id || "",
        title: t.title || "",
        notes: t.notes || "",
        due: t.due || "",
        status: t.status || "",
      })) || [];

    return { success: true, data: { tasks: formatted }, message: "Tasks fetched successfully" };
  } catch (err: any) {
    console.error("[Tasks Error]", err);
    return {
      success: false,
      message: isTokenExpiredError(err)
        ? "Tasks token expired. Please reconnect Google."
        : err.message || "Failed to fetch tasks",
    };
  }
}



export async function getGmailUnreadCount(userId: string) {
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });
    const allMessages: gmail_v1.Schema$Message[] = [];
    let nextPageToken: string | undefined;

    do {
      const res: GaxiosResponse<gmail_v1.Schema$ListMessagesResponse> =
        await gmail.users.messages.list({
          userId: "me",
          labelIds: ["INBOX", "UNREAD"],
          maxResults: 100,
          pageToken: nextPageToken,
        });
      if (res.data.messages) allMessages.push(...res.data.messages);
      nextPageToken = res.data.nextPageToken || undefined;
    } while (nextPageToken);

    const messages = [];
    for (const msg of allMessages.slice(0, 5)) {
      const detail = await gmail.users.messages.get({
        userId: "me",
        id: msg.id!,
        format: "full",
      });
      const headers = detail.data.payload?.headers || [];
      const getHeader = (n: string) =>
        headers.find((h) => h.name?.toLowerCase() === n)?.value || "";
      messages.push({
        id: msg.id!,
        subject: getHeader("subject") || "No subject",
        sender: getHeader("from") || "Unknown sender",
        date: getHeader("date") || "Unknown date",
        snippet: detail.data.snippet || "",
      });
    }

    return { success: true, data: { unreadCount: allMessages.length, messages } };
  } catch (err: any) {
    console.error("[Gmail Error]", err);
    return {
      success: false,
      message: isTokenExpiredError(err)
        ? "Gmail token expired. Please reconnect Google."
        : err.message || "Failed to fetch unread Gmail messages",
    };
  }
}



export async function uploadDriveFile(
  userId: string,
  name: string,
  mimeType: string,
  content: string
) {
  console.log(`[Drive Upload] Starting upload for: ${name}`);
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);
    const drive = google.drive({ version: "v3", auth: oauth2Client });

    const buffer = Buffer.from(content, "base64");
    const { Readable } = await import("stream");
    const fileStream = Readable.from(buffer);

    const res = await drive.files.create({
      requestBody: { name, mimeType },
      media: { mimeType, body: fileStream },
      fields: "id,name,webViewLink",
    });

    return { success: true, message: "File uploaded", data: res.data };
  } catch (err: any) {
    console.error("[Drive Upload Error]", err);
    return {
      success: false,
      message: isTokenExpiredError(err)
        ? "Drive token expired. Please reconnect Google."
        : err.message || "Drive upload failed",
    };
  }
}



export async function appendGoogleSheet(
  userId: string,
  sheetId: string,
  values: any[][]
) {
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const sheets = google.sheets({ version: "v4", auth: oauth2Client });
    const res = await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range: "Sheet1!A1", // Modify range as needed
      valueInputOption: "RAW",
      requestBody: { values },
    });

    return { success: true, data: res.data };
  } catch (err: any) {
    console.error("[Sheets Append Error]", err);
    throw new Error(err.message || "Failed to append to Google Sheet");
  }
}

export async function updateGoogleSheet(
  userId: string,
  sheetId: string,
  range: string,
  values: any[][]
) {
  try {
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const sheets = google.sheets({ version: "v4", auth: oauth2Client });
    const res = await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range,
      valueInputOption: "RAW",
      requestBody: { values },
    });

    return { success: true, data: res.data };
  } catch (err: any) {
    console.error("[Sheets Update Error]", err);
    throw new Error(err.message || "Failed to update Google Sheet");
  }
}



export async function createGoogleDoc(
  userId: string,
  title: string,
  content?: string
) {
  try {
    
    const tokens = await ensureValidAccessToken(userId);
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const docs = google.docs({ version: "v1", auth: oauth2Client });
    const drive = google.drive({ version: "v3", auth: oauth2Client });

   
    const createRes = await drive.files.create({
      requestBody: {
        name: title || "Untitled Document",
        mimeType: "application/vnd.google-apps.document",
      },
      fields: "id",
    });

    const documentId = createRes.data.id;
    if (!documentId) throw new Error("Failed to create Google Document");

    
    if (content) {
      await docs.documents.batchUpdate({
        documentId,
        requestBody: {
          requests: [
            {
              insertText: {
                text: content,
                endOfSegmentLocation: {}, 
              },
            },
          ],
        },
      });
    }

  
    return {
      success: true,
      message: "Google Document created successfully",
      data: { documentId },
    };
  } catch (err: any) {
    console.error("[Google Docs Error]", err);
    return {
      success: false,
      message: err.message || "Failed to create Google Document",
    };
  }
}

