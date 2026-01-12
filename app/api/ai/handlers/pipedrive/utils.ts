
export function normalizePipedriveList(resRaw: any): { data: any[] } {
  if (!resRaw) return { data: [] };

  if (Array.isArray(resRaw)) return { data: resRaw };

  if (Array.isArray(resRaw.data)) return { data: resRaw.data };

  if (resRaw.data && Array.isArray(resRaw.data.items)) {
    return { data: resRaw.data.items.map((i: any) => i.item ?? i) };
  }

  if (Array.isArray(resRaw.items)) {
    return { data: resRaw.items.map((i: any) => i.item ?? i) };
  }

  const values = Object.values(resRaw).filter((v: any) => typeof v === "object");
  return { data: values };
}


export function extractCommonFields(prompt: string) {
  const nameMatch =
    prompt.match(/(?:contact|deal|activity)\s+([A-Za-z0-9\s]+)/i) ||
    prompt.match(/named\s+([A-Za-z0-9\s]+)/i) ||
    prompt.match(/called\s+([A-Za-z0-9\s]+)/i);

  const phoneMatch = prompt.match(/\+?\d{7,15}/);
  const emailMatch = prompt.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const orgMatch = prompt.match(
    /\b(?:company|org|organization)\s+([A-Za-z0-9\s]+)/i
  );
  const valueMatch = prompt.match(/\b(\d{3,})\b/);
  const dateMatch = prompt.match(/\b(20\d{2}-\d{2}-\d{2})\b/);

  return {
    name: nameMatch?.[1]?.trim() ?? "",
    phone: phoneMatch?.[0]?.replace(/\s|-/g, "") ?? null,
    email: emailMatch?.[0] ?? null,
    org: orgMatch?.[1]?.trim() ?? null,
    value: valueMatch ? Number(valueMatch[1]) : null,
    date: dateMatch?.[1] ?? null,
  };
}
