import { pdFetchWithResolve } from "../../agent/utils/pdFetchWithResolve";
import { normalizePipedriveList } from "./utils";
import { resolveUserId } from "../../agent/utils/resolveUserId";
import type { AgentOutput } from "../../agent/types";

export async function listEntities(
  userId: string,
  entity: "contact" | "deal" | "activity",
  endpoint: string
): Promise<AgentOutput> {
  console.log(" [Pipedrive] listEntities:", { userId, entity, endpoint });

  try {
  
    const realUserId = await resolveUserId(userId);
    console.log(" Resolved realUserId:", realUserId);


    let items: any[] = [];
    let start = 0;
    const limit = 500;

    while (true) {
      const url = `${endpoint}?limit=${limit}&start=${start}`;
      console.log(` Fetching ${entity} batch from ${start}...`);
      const resRaw = await pdFetchWithResolve(realUserId, url);
      const normalized = normalizePipedriveList(resRaw);
      const batch = normalized.data || [];

      if (!batch.length) break;

      items = items.concat(batch);
      console.log(` Retrieved ${batch.length} ${entity}s (total: ${items.length})`);

      if (batch.length < limit) break;
      start += limit;
    }

    if (!items.length) {
      return {
        reply: `No ${entity}s found in your Pipedrive.`,
        handledBy: "pipedrive",
        success: true,
      };
    }

  
    const formatted = items.slice(0, 10).map((item: any, i: number) => {
      if (entity === "deal") {
        return `${i + 1}. ${item.title} — ${item.status?.toUpperCase() || "UNKNOWN"} — $${item.value ?? 0}`;
      }
      if (entity === "activity") {
        return `${i + 1}. ${item.subject} — ${item.type || "task"} — ${item.due_date || "no due date"}`;
      }

      const phone = item.phone?.[0]?.value || "";
      const email = item.email?.[0]?.value || "";
      return `${i + 1}. ${item.name || "Unnamed Contact"}${email ? ` — ${email}` : ""}${phone ? ` — ${phone}` : ""}`;
    });

    return {
      reply: `Your ${entity}s:\n\n${formatted.join("\n")}`,
      handledBy: "pipedrive",
      success: true,
    };
  } catch (err: any) {
    console.error(" [listEntities] Exception:", err);
    return {
      reply: `Error listing ${entity}s: ${err.message || err}`,
      handledBy: "pipedrive",
      success: false,
    };
  }
}

export async function countEntities(
  userId: string,
  entity: "contact" | "deal" | "activity",
  endpoint: string
): Promise<AgentOutput> {
  console.log(" [Pipedrive] countEntities:", { userId, entity, endpoint });

  try {
    const realUserId = await resolveUserId(userId);
    console.log(" Resolved realUserId:", realUserId);

    const resRaw = await pdFetchWithResolve(realUserId, `${endpoint}?limit=500`);
    const normalized = normalizePipedriveList(resRaw);
    const total = normalized.data?.length ?? 0;

    return {
      reply: `You have ${total} ${entity}${total === 1 ? "" : "s"} in Pipedrive.`,
      handledBy: "pipedrive",
      success: true,
    };
  } catch (err: any) {
    console.error(" [countEntities] Exception:", err);
    return {
      reply: `Error counting ${entity}s: ${err.message || err}`,
      handledBy: "pipedrive",
      success: false,
    };
  }
}
