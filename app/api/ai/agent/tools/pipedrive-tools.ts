// src/app/api/ai/agent/tools/pipedrive-tools.ts
type AnyObj = Record<string, any>;

async function apiGet(path: string, params?: AnyObj) {
  const url = new URL(path, process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000');
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const res = await fetch(url.toString(), { method: 'GET', headers: { 'Content-Type': 'application/json' } });
  const json = await res.json();
  if (!res.ok || json?.success === false) throw new Error(json?.message || 'Pipedrive GET failed');
  return json?.data ?? json;
}

async function apiPost(path: string, body?: AnyObj) {
  const url = new URL(path, process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000');
  const res = await fetch(url.toString(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const json = await res.json();
  if (!res.ok || json?.success === false) throw new Error(json?.message || 'Pipedrive POST failed');
  return json?.data ?? json;
}

async function apiPut(path: string, body?: AnyObj) {
  const url = new URL(path, process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000');
  const res = await fetch(url.toString(), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const json = await res.json();
  if (!res.ok || json?.success === false) throw new Error(json?.message || 'Pipedrive PUT failed');
  return json?.data ?? json;
}

async function apiDelete(path: string, params?: AnyObj) {
  const url = new URL(path, process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000');
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const res = await fetch(url.toString(), { method: 'DELETE' });
  const json = await res.json();
  if (!res.ok || json?.success === false) throw new Error(json?.message || 'Pipedrive DELETE failed');
  return json?.data ?? json;
}

export const pipedriveTools = {
  // ========================
  // 🔹 DEALS
  // ========================
  async pipedrive_list_deals({ userId }: { userId: string }) {
    return apiGet("/api/pipedrive/deals", { userId });
  },
  async pipedrive_create_deal(params: AnyObj) {
    return apiPost("/api/pipedrive/deals", params);
  },
  async pipedrive_update_deal(params: AnyObj) {
    return apiPut("/api/pipedrive/deals", params);
  },
  async pipedrive_move_deal({
    userId,
    id,
    stage_id,
  }: {
    userId: string;
    id: string;
    stage_id: string;
  }) {
    return apiPut("/api/pipedrive/deals", { userId, id, stage_id });
  },
  async pipedrive_delete_deal({
    userId,
    id,
  }: {
    userId: string;
    id: string;
  }) {
    return apiDelete("/api/pipedrive/deals", { userId, id });
  },

  // ========================
  // 🔹 CONTACTS
  // ========================
  async pipedrive_list_contacts({ userId }: { userId: string }) {
    return apiGet("/api/pipedrive/contacts", { userId });
  },
  async pipedrive_create_contact(params: AnyObj) {
    return apiPost("/api/pipedrive/contacts", params);
  },
  async pipedrive_update_contact(params: AnyObj) {
    return apiPut("/api/pipedrive/contacts", params);
  },
  async pipedrive_search_contacts({
    userId,
    q,
  }: {
    userId: string;
    q: string;
  }) {
    return apiGet("/api/pipedrive/contacts", { userId, q });
  },

  // 🧩 NEW: Get contact by ID
  async pipedrive_get_contact({
    userId,
    contactId,
  }: {
    userId: string;
    contactId: number | string;
  }) {
    return apiGet("/api/pipedrive/contacts/get", { userId, contactId });
  },

  // 🧩 NEW: Get contact by email
 async pipedrive_get_contact_by_email({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  // first, search by email
  const search = await apiGet("/api/pipedrive/contacts/search", {
    userId,
    term: email,
    fields: "email",
  });

  const match =
    search?.data?.items?.[0]?.item ||
    search?.items?.[0]?.item ||
    (Array.isArray(search) ? search[0] : null);

  if (!match || !match.id) {
    return { success: false, message: `No contact found for ${email}` };
  }

  // then, fetch full record by ID
  return apiGet("/api/pipedrive/contacts/get", {
    userId,
    contactId: match.id,
  });
},


  // 🧩 NEW: Get contact by phone
  async pipedrive_get_contact_by_phone({
    userId,
    phone,
  }: {
    userId: string;
    phone: string;
  }) {
    return apiGet("/api/pipedrive/contacts/get", { userId, phone });
  },
  
  // ========================
  // 🔹 ACTIVITIES
  // ========================
  async pipedrive_list_activities({ userId }: { userId: string }) {
    return apiGet("/api/pipedrive/activities", { userId });
  },
  async pipedrive_create_activity(params: AnyObj) {
    return apiPost("/api/pipedrive/activities", params);
  },
  async pipedrive_update_activity(params: AnyObj) {
    return apiPut("/api/pipedrive/activities", params);
  },

  // ========================
  // 🔹 PIPELINES / STATS
  // ========================
  async pipedrive_get_pipelines({ userId }: { userId: string }) {
    return apiGet("/api/pipedrive/pipelines", { userId });
  },
  async pipedrive_get_deal_statistics({ userId }: { userId: string }) {
    return apiGet("/api/pipedrive/stats", { userId });
  },
};
