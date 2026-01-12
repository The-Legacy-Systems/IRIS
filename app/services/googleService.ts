export async function createDoc(title: string, content: string) {
  const res = await fetch('/api/dashboard/docs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content }),
  });
  return res.json();
}


export async function writeSheet(
  sheetId: string,
  range: string,
  values: any[][],
  mode: 'update' | 'append'
) {
  const endpoint =
    mode === 'update'
      ? '/api/dashboard/sheets/update'
      : '/api/dashboard/sheets/append';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sheetId, range, values }),
  });

  return await res.json();
}

