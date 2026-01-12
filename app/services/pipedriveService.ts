// src/services/pipedriveService.ts
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';


async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    cache: 'no-store', 
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    throw new Error('Invalid JSON response from Pipedrive API');
  }


  if (!res.ok) {
    const msg =
      data?.error ||
      data?.message ||
      data?.error_message ||
      `Pipedrive request failed (${res.status})`;
    throw new Error(msg);
  }


  return data?.data || data?.items || data;
}

export const PipedriveService = {
 
  listDeals: (userId: string) =>
    request(`/api/pipedrive/deals?userId=${encodeURIComponent(userId)}`),

  createDeal: (body: any) =>
    request(`/api/pipedrive/deals`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateDeal: (body: any) =>
    request(`/api/pipedrive/deals`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteDeal: (userId: string, id: string) =>
    request(
      `/api/pipedrive/deals?userId=${encodeURIComponent(
        userId
      )}&id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),


  listContacts: (userId: string) =>
    request(`/api/pipedrive/contacts?userId=${encodeURIComponent(userId)}`),

  createContact: (body: any) =>
    request(`/api/pipedrive/contacts`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateContact: (body: any) =>
    request(`/api/pipedrive/contacts`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  searchContacts: (userId: string, q: string) =>
    request(
      `/api/pipedrive/contacts?userId=${encodeURIComponent(
        userId
      )}&q=${encodeURIComponent(q)}`
    ),

 
listActivities: (userId: string) =>
  request(`/api/pipedrive/activities?userId=${encodeURIComponent(userId)}`),

createActivity: (body: any) =>
  request(`/api/pipedrive/activities`, {
    method: 'POST',
    body: JSON.stringify(body),
  }),

updateActivity: (body: any) =>
  request(`/api/pipedrive/activities`, {
    method: 'PUT',
    body: JSON.stringify(body),
  }),


 
  getPipelines: (userId: string) =>
    request(`/api/pipedrive/pipelines?userId=${encodeURIComponent(userId)}`),

  getDealStats: (userId: string) =>
    request(`/api/pipedrive/stats?userId=${encodeURIComponent(userId)}`),
};
