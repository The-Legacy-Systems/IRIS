const BASE_URL =
  process.env.PIPEDRIVE_BASE_URL || 'https://hellion-studios.pipedrive.com/api/v1';


export async function pipedriveRequest(
  endpoint: string,
  accessToken: string, 
  method: string = 'GET',
  body?: Record<string, any>
) {
  const url = `${BASE_URL}${endpoint}`;

  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`, 
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();

  if (!res.ok || data.success === false) {
    throw new Error(data.error || data.message || `Pipedrive Error: ${res.statusText}`);
  }

  return data.data || data;
}
