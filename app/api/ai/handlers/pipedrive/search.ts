import { pdFetchWithResolve } from "../../agent/utils/pdFetchWithResolve";


export async function getPipedriveContact(
  userId: string,
  searchTerm: string
): Promise<{
  reply: string;
  handledBy: string;
  success: boolean;
}> {
  console.log("🟢 [getPipedriveContact] Start --------------------------");
  console.log("User:", userId);
  console.log("Search term:", searchTerm);


  let cleanedTerm = searchTerm
    .replace(
      /fetch|contact|from pipedrive|pull|show|find|with email|in pipedrive/gi,
      ""
    )
    .replace(/[“”"']/g, "") 
    .replace(/[.,;!?]+$/, "") 
    .trim()
    .toLowerCase();


  const emailMatch = cleanedTerm.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/
  );
  const finalTerm = emailMatch ? emailMatch[0].toLowerCase() : cleanedTerm;

  if (!finalTerm) {
    console.warn(" No valid search term after cleaning.");
    return {
      reply: "Please provide a name, phone, or email to search in Pipedrive.",
      handledBy: "pipedrive",
      success: true,
    };
  }

  console.log(" Cleaned search term:", finalTerm);


  console.log(" Fetching all contacts from Pipedrive...");
  const res = await pdFetchWithResolve(userId, "persons?limit=60&start=0", "GET");
  console.log(" [pdFetchWithResolve] Success: persons?limit=60&start=0");

  const allContacts = (res?.data as any[]) || res || [];
  console.log(` Retrieved ${allContacts.length || 0} contacts.`);

  if (!Array.isArray(allContacts) || !allContacts.length) {
    return {
      reply: "No contacts found in your Pipedrive account.",
      handledBy: "pipedrive",
      success: true,
    };
  }

  
  const results = allContacts.filter((person: any) => {
    const name = (person.name || "").toLowerCase();

    const phones = (Array.isArray(person.phone) ? person.phone : []).map(
      (p: { value: string }) => (p.value ? p.value.toLowerCase() : "")
    );

    const emails = (Array.isArray(person.email) ? person.email : []).map(
      (e: { value: string }) => (e.value ? e.value.toLowerCase() : "")
    );

    return (
      name.includes(finalTerm) ||
      phones.some((ph: string) => ph.includes(finalTerm)) ||
      emails.some((em: string) => em.includes(finalTerm))
    );
  });

  if (!results.length) {
    console.log(" No contact matched:", finalTerm);
    return {
      reply: `No contact found matching "${finalTerm}" in your Pipedrive account.`,
      handledBy: "pipedrive",
      success: true,
    };
  }


  const replyLines = results.map((p: any, idx: number) => {
    const name = p.name || "Unnamed";
    const email = Array.isArray(p.email) && p.email[0]?.value ? p.email[0].value : "";
    const phone = Array.isArray(p.phone) && p.phone[0]?.value ? p.phone[0].value : "";


    const parts: string[] = [name];
    if (email) parts.push(email);
    if (phone) parts.push(phone);

    return `${idx + 1}. ${parts.join(" — ")}`;
  });

  const reply =
    results.length === 1
      ? `Found 1 contact:\n\n${replyLines.join("\n")}`
      : `Found ${results.length} contacts:\n\n${replyLines.join("\n")}`;

  console.log(" Matched contacts:", results.length);

  return {
    reply,
    handledBy: "pipedrive",
    success: true,
  };
}
