// src/app/api/ai/agent/tools/google-tools.ts

export const googleTools = {

    google_calendar_list: async (userId: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/calendar/list?userId=${userId}`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
        });
        return res.json();
    },

    google_calendar_create: async (payload: {
        userId: string;
        userEmail?: string;
        title: string;
        start: string;
        end: string;
    }) => {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
        if (!baseUrl) console.warn(" NEXT_PUBLIC_APP_URL missing — using relative path.");


        console.log(" [GoogleTool] Sending body:", {
            ...payload,
            summary: payload.title,
            userEmail: payload.userEmail || payload.userId,
        });

        const res = await fetch(`${baseUrl}/api/google/calendar/create`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                ...payload,
                summary: payload.title,
                userEmail: payload.userEmail || payload.userId,
            }),
        });

        return res.json();
    },




    google_calendar_delete: async (payload: { userId: string; eventId: string }) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/calendar/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            credentials: "include",
        });
        return res.json();
    },

    google_calendar_find_availability: async (payload: { userId: string; start: string; end: string }) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/calendar/availability`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            credentials: "include",
        });
        return res.json();
    },


    google_drive_search: async (q: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/search?q=${encodeURIComponent(q)}`);
        return res.json();
    },

    google_drive_list: async (folderId?: string) => {
        const url = `${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/list${folderId ? `?folderId=${encodeURIComponent(folderId)}` : ""}`;
        const res = await fetch(url);
        return res.json();
    },

    google_drive_upload: async (file: File, parentId?: string) => {
        const fd = new FormData();
        fd.append("file", file);
        if (parentId) fd.append("parentId", parentId);
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/upload`, {
            method: "POST",
            body: fd,
            credentials: "include",
        });
        return res.json();
    },

    google_drive_create_folder: async (name: string, parentId?: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/create-folder`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, parentId }),
            credentials: "include",
        });
        return res.json();
    },

    google_drive_share: async (fileId: string, targetEmail: string, role: "reader" | "commenter" | "writer" = "reader") => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/share`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileId, targetEmail, role }),
            credentials: "include",
        });
        return res.json();
    },

    google_drive_get_file: async (fileId: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/get-file?fileId=${encodeURIComponent(fileId)}`);
        return res.json();
    },

    google_drive_delete: async (fileId: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/drive/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileId }),
            credentials: "include",
        });
        return res.json();
    },


    google_docs_create: async (
        titleOrParams: string | { title: string; content?: string; userId?: string },
        content?: string
    ) => {

        let title: string;
        let bodyContent: string | undefined;
        let userId: string | undefined;

        if (typeof titleOrParams === "string") {
            title = titleOrParams;
            bodyContent = content;
        } else {
            title = titleOrParams.title;
            bodyContent = titleOrParams.content;
            userId = titleOrParams.userId;
        }

        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/docs/create`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, content: bodyContent, userId }),
            credentials: "include",
        });

        return res.json();
    },


    google_docs_read: async (documentId: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/docs/read?documentId=${encodeURIComponent(documentId)}`);
        return res.json();
    },

    google_docs_update: async (documentId: string, requests: any[]) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/docs/update`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ documentId, requests }),
            credentials: "include",
        });
        return res.json();
    },

    google_docs_append: async (documentId: string, text: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/docs/append`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ documentId, text }),
            credentials: "include",
        });
        return res.json();
    },

    google_docs_list: async (userId: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/docs/list?userId=${userId}`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
        });
        return res.json();
    },

    google_docs_search: async (
        queryOrParams: string | { query: string; userId?: string }
    ) => {


        let query: string;
        let userId: string | undefined;

        if (typeof queryOrParams === "string") {
            query = queryOrParams;
        } else {
            query = queryOrParams.query;
            userId = queryOrParams.userId;
        }

        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/docs/search`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, userId }),
            credentials: "include",
        });

        return res.json();
    },



    google_sheets_create: async ({ title, headers, userId }: any) => {
        const url = `${process.env.NEXT_PUBLIC_APP_URL}/api/google/sheets/create-sheet`;

        console.log(" [GoogleTools] Preparing to call Sheets API");
        console.log(" API URL:", url);
        console.log(" Payload being sent:", { title, headers, userId });
        console.log(" Environment NEXT_PUBLIC_APP_URL:", process.env.NEXT_PUBLIC_APP_URL);

        try {
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, headers, userId }),
                credentials: "include",
            });

            console.log(" [GoogleTools] Response status:", res.status);
            const json = await res.json();
            console.log(" [GoogleTools] Response JSON:", json);
            return json;
        } catch (err) {
            console.error(" [GoogleTools] Fetch failed:", err);
            return { success: false, message: String(err) };
        }
    },

    google_sheets_search: async ({ query, userId }: any) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/sheets/search`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, userId }),
            credentials: "include",
        });
        return res.json();
    },


    google_sheets_format: async (spreadsheetId: string, requests: any[]) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/sheets/format`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ spreadsheetId, requests }),
            credentials: "include",
        });
        return res.json();
    },

    google_sheets_formula: async (spreadsheetId: string, range: string, formula: string) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/google/sheets/formula`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ spreadsheetId, range, formula }),
            credentials: "include",
        });
        return res.json();
    },
    google_sheets_list: async (userId: string) => {
        const res = await fetch(
            `${process.env.NEXT_PUBLIC_APP_URL}/api/google/sheets/list?userId=${userId}`,
            {
                method: "GET",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
            }
        );

        return res.json();
    }


};
