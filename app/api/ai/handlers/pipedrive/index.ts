import { pdFetchWithResolve } from "../../agent/utils/pdFetchWithResolve";
import { getPipedriveContact } from "./search";
import { createEntity } from "./create";
import { updateEntity } from "./update";
import { deleteEntity } from "./delete";
import { listEntities, countEntities } from "./list";
import { extractCommonFields } from "./utils";
import type { AgentOutput } from "../../agent/types";


export async function handlePipedriveTask(
  userId: string,
  route: {
    action: string;
    name: any;
    email : string;
    entity:string;
  },
  prompt: string,
  context: string | null,
  
): Promise<AgentOutput> {
  console.log("\n===============================");
  console.log("🟩 [Pipedrive Controller] START");
  console.log("raw action:", route.action);
  console.log("extracted_data:", route.name);
  console.log("===============================");

  try {
   
    let action = route.action;
    if (action === "update_contact") action = "update";
    if (action === "modify_contact") action = "update";
    if (action === "create_contact") action = "create";
    if (action === "search_contact") action = "search";
    if (action === "delete_contact") action = "delete";


    const entity =
      route.entity||
      (/deal/i.test(prompt) && "deal") ||
      (/activity|task/i.test(prompt) && "activity") ||
      "contact";

    const fields = extractCommonFields(prompt);
    const data = { ...fields, ...(route || {}) };

    console.log("normalized action:", action);
    console.log("resolved entity:", entity);
    console.log("final data:", data);

    switch (action) {
      
      case "search": {
        const term =
          data.email ||
          data.name ||
          data.phone ||
          prompt;

        return await getPipedriveContact(userId, term);
      }

      
      case "list": {
        return await listEntities(
          userId,
          entity,
          entity === "deal"
            ? "deals"
            : entity === "activity"
              ? "activities"
              : "persons"
        );
      }

     
      case "count": {
        return await countEntities(
          userId,
          entity,
          entity === "deal"
            ? "deals"
            : entity === "activity"
              ? "activities"
              : "persons"
        );
      }

    
      case "create": {
        return await createEntity(userId, entity, prompt, data);
      }

      
      case "update": {
       

        let syntheticPrompt = "update";

        if (entity === "contact") syntheticPrompt += " contact";
        if (entity === "deal") syntheticPrompt += " deal";
        if (entity === "activity") syntheticPrompt += " activity";

        if (data.name) syntheticPrompt += ` ${data.name}`;
        if (data.email) syntheticPrompt += ` email ${data.email}`;
        if (data.phone) syntheticPrompt += ` phone ${data.phone}`;
        if (data.value) syntheticPrompt += ` value ${data.value}`;
        if (data.date) syntheticPrompt += ` date ${data.date}`;

        console.log(" synthetic update prompt:", syntheticPrompt);

        return await updateEntity(userId, entity, syntheticPrompt, data.name, data.email);
      }

      
      case "delete": {
        return await deleteEntity(userId, entity, data);
      }

      
      default:
        return {
          reply:
            "I can manage your Pipedrive CRM.\n\n" +
            "Examples:\n" +
            "• update contact zawar to email zawar12@gmail.com\n" +
            "• create deal with zawar budget 3000\n" +
            "• list activities\n" +
            "• delete contact ali",
          handledBy: "pipedrive",
          success: true,
        };
    }
  } catch (error: any) {
    console.error(" [Pipedrive Error]:", error);
    return {
      reply: `Pipedrive error: ${error.message || error}`,
      handledBy: "pipedrive",
      success: false,
    };
  }
}
