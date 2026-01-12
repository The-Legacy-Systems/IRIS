// src/app/api/ai/agent/controller.ts

import {
  getGoogleTasks,
  getDriveFiles,
  getGmailUnreadCount,
} from "../handlers/google";
import { handleSalesforceTask } from "../handlers/salesforce-handler";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";
import { AgentInput, AgentOutput } from "./types";
import { callOpenAi } from "../../../services/openaiService";
import { determineServiceRoute } from "../../../services/agentRoutingService";
import type { Message } from "../../../types-interfaces/openai";
import { pdFetch } from "../../../lib/pipedriveClient";
import { googleTools } from "@/app/api/ai/agent/tools/google-tools";
import { getCredByEmail } from "@/app/api/google/utils/auth";

import { pdFetchWithResolve } from "./utils/pdFetchWithResolve";
import { parseContext } from "./utils/parseContext";
import { safeJsonParse } from "./utils/safeJsonParse";
import { handlePipedriveTask } from "../handlers/pipedrive/index";
import * as GoogleService from "./services/googleService";
import { buildGmailQuery } from "./utils/buildGmailQuery";
import { searchEmails, modifyEmail, replyToEmail, deleteEmail } from "@/app/api/google/gmail";
import { getGmailClient } from "@/app/api/google/gmail/client";
import { createTask, listTasks, updateTask, deleteTask } from "@/app/api/google/tasks/handlers"

function cleanContext(context?: string | null) {
  if (!context) return null;

  return context
    .split("\n")
    .filter(
      (line) =>
        !line.startsWith("Assistant:") &&
        !line.includes("Something went wrong")
    )
    .join("\n")
    .trim();
}

function buildSmartGmailQuery(prompt: string, email?: string, subject?: string) {
  const parts: string[] = ["in:anywhere"];

  const hasTo =
    /sent to|email to|to\s+\S+@\S+/i.test(prompt);

  const hasFrom =
    /from\s+\S+@\S+/i.test(prompt);

  if (email) {
    if (hasTo && hasFrom) {
      // both mentioned → OR search
      parts.push(`(to:${email} OR from:${email})`);
    } else if (hasTo) {
      parts.push(`to:${email}`);
    } else if (hasFrom) {
      parts.push(`from:${email}`);
    } else {
      // fallback → try both
      parts.push(`(from:${email} OR to:${email})`);
    }
  }

  if (subject) {
    parts.push(subject);
  }

  return parts.join(" ");
}



// src/app/api/ai/agent/controller.ts
import { sendGmailEmail } from "./services/googleService";

export async function processAIDecision(userId: string, decision: any) {
  if (decision.service === "gmail" && decision.action === "create") {
    const { recipient, message } = decision.extracted_data;
    if (!recipient || !message) return { success: false, message: "Missing recipient or message" };

    // ✅ Send email automatically
    const sendResult = await sendGmailEmail(userId, recipient, message);
    return sendResult;
  }

  // Handle other services like drive, calendar, docs...
  return { success: false, message: "Service not handled yet" };
}


async function extractPipedriveIntent(
  prompt: string,
  context?: string | null
): Promise<{
  action: "update_contact" | "create_contact" | "search_contact" | "unknown";
  name?: string;
  email?: string;
}> {
  const messages: Message[] = [
    {
      role: "system",
      content: `
You are an AI command parser for Pipedrive CRM.
Always return ONLY JSON.

Rules:
1. Recognize actions: create, update, modify, delete, search, list, count.
2. Recognize entities: contact, deal, activity.
3. Extract important fields: name, email, phone, org, value, date.
4. If unsure, return { "action": "unknown" }

Examples:
User: list of activities in pipedrive
{
  "action": "list",
  "entity": "activity"
}

User: list all deals
{
  "action": "list",
  "entity": "deal"
}

User: update contact abc email abcd@gmail.com
{
  "action": "update_contact",
  "name": "abc",
  "email": "abcd@gmail.com"
}

      `.trim(),
    },
    ...(context ? parseContext(context) : []),
    { role: "user", content: prompt },
  ];

  const raw = (await callOpenAi(messages)).trim();
  return safeJsonParse(raw, { action: "unknown" });
}



export async function handleAgentTask(
  input: AgentInput
): Promise<AgentOutput> {
  try {
    const { context, userId, prompt, mode = "text" } = input;



    if (!prompt?.trim()) {
      return {
        reply: "Please provide a valid message.",
        handledBy: "fallback",
        success: false,
      };
    }

    if (!userId) {
      return {
        reply: "User identity missing. Please log in again.",
        handledBy: "fallback",
        success: false,
      };
    }


    const cleanContextForRouting = (ctx?: string | null) =>
      ctx
        ? ctx
          .split("\n")
          .filter((l) => !l.trim().startsWith("Assistant:"))
          .filter((l) => !l.includes("Something went wrong"))
          .join("\n")
          .trim()
          .slice(0, 1200)
        : "";

    const sanitizedPrompt = prompt.trim().slice(0, 1000);
    console.log("Normalized Prompt →", sanitizedPrompt);


    const isPipedriveExplicit =
      /\b(pipedrive|crm|contact|deal|lead)\b/i.test(sanitizedPrompt);

    if (isPipedriveExplicit) {
      console.log(" FORCED PIPEDRIVE ROUTE");

      const intent = await extractPipedriveIntent(
        sanitizedPrompt,
        context
      );

      console.log(" PIPEDRIVE INTENT →", intent);

      return await handlePipedriveTask(
        userId,
        intent,
        sanitizedPrompt,
        context
      );
    }


    const routingContext = cleanContextForRouting(context);
    const route = await determineServiceRoute(
      sanitizedPrompt,
      routingContext
    );

    const rawService = (route?.service || "general") as
      | "gmail"
      | "drive"
      | "calendar"
      | "tasks"
      | "docs"
      | "sheets"
      | "salesforce"
      | "pipedrive"
      | "general";

    const normalizedService =
      ["gmail", "drive", "calendar", "sheets", "tasks", "docs"].includes(
        rawService
      )
        ? "google"
        : rawService === "salesforce" || rawService === "pipedrive"
          ? rawService
          : "general";



    if (
      normalizedService === "google" &&
      rawService === "gmail" &&
      route.action === "create"
    ) {
      const recipient = route.extracted_data?.recipient;
      const message = route.extracted_data?.message;
      const subject =
        route.extracted_data?.subject || "IRIS AI Email";

      if (!recipient || !message) {
        return {
          reply: "Cannot send email: missing recipient or message.",
          handledBy: "google",
          success: false,
        };
      }

      const sendResult = await GoogleService.sendGmailEmail({
        userId,
        recipient,
        message,
        subject,
      });

      return {
        reply: sendResult.success
          ? ` Email sent to ${recipient} successfully!`
          : ` Failed to send email: ${sendResult.message}`,
        handledBy: "google",
        success: !!sendResult.success,
      };
    }



    if (
      normalizedService === "google" &&
      rawService === "gmail" &&
      route.action === "delete"
    ) {
      const { query } = route.extracted_data || {};

      if (!query) {
        return {
          reply: "Cannot delete email: no target email found.",
          handledBy: "google",
          success: false,
        };
      }

      console.log("DELETE QUERY →", query);

      const searchResult = await searchEmails(userId, query);
      const messageId = searchResult?.messages?.[0]?.id;

      if (!messageId) {
        return {
          reply: "No matching email found to delete.",
          handledBy: "google",
          success: false,
        };
      }

      const deleteResult = await deleteEmail(userId, messageId);

      return {
        reply: " Email deleted successfully.",
        handledBy: "google",
        success: deleteResult?.success !== false,
      };
    }

    if (normalizedService === "google" && rawService === "tasks") {
      const { title } = route.extracted_data || {};

      switch (route.action) {
        case "create": {
          const taskTitle =
            route.extracted_data?.title ||
            sanitizedPrompt
              .replace(/create|add|task|name|banao|aik/gi, "")
              .trim();

          const res = await createTask(userId, taskTitle);

          return {
            reply: ` Task **"${res.title}"** created successfully.`,
            handledBy: "google",
            success: true,
          };
        }



        case "list": {
          const res = await listTasks(userId);
          return {
            reply: res.tasks.map((t: any) => `• ${t.title}`).join("\n"),
            handledBy: "google",
            success: true,
          };
        }

        case "modify": {
          const tasks = await listTasks(userId);
          const task = tasks.tasks.find((t: any) =>
            t.title.toLowerCase().includes(title.toLowerCase())
          );
          if (!task)
            return { reply: "Task not found.", handledBy: "google", success: false };

          await updateTask(userId, task.id, { status: "completed" });
          return {
            reply: " Task marked as completed.",
            handledBy: "google",
            success: true,
          };
        }

        case "delete": {
          const title =
            route.extracted_data?.title ||
            sanitizedPrompt
              .replace(/delete|remove|task|name|banao|aik/gi, "")
              .trim()
              .toLowerCase();

          const res = await listTasks(userId);

          if (!Array.isArray(res.tasks) || res.tasks.length === 0) {
            return {
              reply: " No tasks found to delete.",
              handledBy: "google",
              success: false,
            };
          }

          const task = res.tasks.find(
            (t: any) => t.title?.toLowerCase() === title
          );

          if (!task) {
            return {
              reply: ` No task found with name "${title}".`,
              handledBy: "google",
              success: false,
            };
          }

          await deleteTask(userId, task.id);

          return {
            reply: ` Task **"${task.title}"** deleted successfully.`,
            handledBy: "google",
            success: true,
          };
        }

      }
    }





    if (
      normalizedService === "google" &&
      rawService === "gmail" &&
      route.action === "reply"
    ) {
      const { email, recipient, message, subject } =
        route.extracted_data || {};

      const targetEmail = email || recipient;

      if (!targetEmail || !message) {
        return {
          reply: "Cannot reply: missing email or message.",
          handledBy: "google",
          success: false,
        };
      }

      const query = subject
        ? `from:${targetEmail} subject:"${subject}"`
        : `from:${targetEmail}`;

      console.log("REPLY QUERY →", query);

      const searchResult = await searchEmails(userId, query);
      const messageId = searchResult.messages?.[0]?.id;

      if (!messageId) {
        return {
          reply: "No matching email found to reply.",
          handledBy: "google",
          success: false,
        };
      }

      const gmail = await getGmailClient(userId);

      const original = await gmail.users.messages.get({
        userId: "me",
        id: messageId,
        format: "metadata",
        metadataHeaders: ["From"],
      });

      const threadId = original.data.threadId!;
      const fromHeader =
        original.data.payload?.headers?.find(h => h.name === "From")?.value || "";

      await replyToEmail(
        userId,
        messageId,
        threadId,
        fromHeader,
        route.extracted_data?.message!
      );

      return {
        reply: " Reply sent successfully.",
        handledBy: "google",
        success: true,
      };

    }



    if (
      normalizedService === "google" &&
      rawService === "gmail" &&
      route.action === "modify"
    ) {
      const {
        email,
        recipient,
        subject,
        addLabels = [],
        removeLabels = [],
      } = route.extracted_data || {};


      const targetEmail =
        email ||
        recipient ||
        sanitizedPrompt.match(
          /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/
        )?.[0];

      const query = buildGmailQuery(
        sanitizedPrompt,
        targetEmail,
        subject
      );

      console.log("TARGET EMAIL →", targetEmail);
      console.log("FINAL GMAIL QUERY →", query);

      const searchResult = await searchEmails(userId, query);
      const messageId = searchResult.messages?.[0]?.id;

      if (!messageId) {
        return {
          reply: "No matching email found.",
          handledBy: "google",
          success: false,
        };
      }

      const modifyResult = await modifyEmail(
        userId,
        messageId,
        addLabels,
        removeLabels
      );

      return {
        reply: " Email marked as read and starred.",
        handledBy: "google",
        success: modifyResult?.success !== false,
      };
    }





    if (normalizedService === "google" && rawService !== "gmail") {
      let data: any;
      let replyText = "";

      switch (rawService) {
        case "drive":
          data = await GoogleService.handleDrive(userId);

          if (data?.success && data?.files?.length) {
            replyText =
              `📁 I found ${data.files.length} files in your Drive:\n\n` +
              data.files
                .slice(0, 5)
                .map(
                  (file, i) =>
                    `${i + 1}. ${file.name}\n   🔗 ${file.webViewLink}`
                )
                .join("\n\n");
          } else {
            replyText = "📁 I couldn’t find any files in your Drive.";
          }
          break;

        case "docs":
          data = await GoogleService.handleDocs(
            userId,
            sanitizedPrompt,
            context
          );

          if (data?.success && data?.files?.length) {
            replyText =
              `📄 Here are your recent Google Docs:\n\n` +
              data.files
                .slice(0, 5)
                .map(
                  (file, i) =>
                    `${i + 1}. ${file.name}\n   🔗 ${file.webViewLink}`
                )
                .join("\n\n");
          } else {
            replyText = "📄 I couldn’t find any Google Docs.";
          }
          break;

        case "sheets":
          data = await GoogleService.handleSheets(
            userId,
            sanitizedPrompt,
            context
          );

          if (data?.success && data?.files?.length) {
            replyText =
              `📊 I found ${data.files.length} Google Sheets:\n\n` +
              data.files
                .slice(0, 5)
                .map(
                  (file, i) =>
                    `${i + 1}. ${file.name}\n   🔗 ${file.webViewLink}`
                )
                .join("\n\n");
          } else {
            replyText = "📊 I couldn’t find any Google Sheets.";
          }
          break;

        case "calendar":
          data = await GoogleService.handleCalendar(
            userId,
            sanitizedPrompt,
            context
          );

          if (data?.success && data?.events?.length) {
            replyText =
              `📅 Here are your upcoming events:\n\n` +
              data.events
                .slice(0, 5)
                .map(
                  (event, i) =>
                    `${i + 1}. ${event.summary || "Untitled Event"}\n` +
                    `   🕒 ${event.start}`
                )
                .join("\n\n");
          } else {
            replyText = "📅 You don’t have any upcoming calendar events.";
          }
          break;

        case "tasks":
          data = await GoogleService.handleTasks(userId);

          if (data?.success && data?.tasks?.length) {
            replyText =
              `✅ Here are your pending tasks:\n\n` +
              data.tasks
                .slice(0, 5)
                .map(
                  (task, i) =>
                    `${i + 1}. ${task.title}\n   📌 Status: ${task.status}`
                )
                .join("\n\n");
          } else {
            replyText = "✅ You don’t have any pending tasks.";
          }
          break;

        default:
          replyText = "❌ Unsupported Google action.";
      }

      return {
        reply: replyText,
        handledBy: "google",
        success: !!data?.success,
      };
    }




    if (normalizedService === "salesforce") {
      return await handleSalesforceTask(
        userId,
        sanitizedPrompt,
        context
      );
    }


    const responseStyle =
      mode === "voice"
        ? "Respond concisely in a natural, conversational tone suitable for speech."
        : "Provide a detailed, clear, and professional written response.";

    const messages: Message[] = [
      {
        role: "system",
        content: `You are a helpful assistant. ${responseStyle}`,
      },
      ...(context ? parseContext(context) : []),
      { role: "user", content: sanitizedPrompt },
    ];

    const aiReply = await callOpenAi(messages);

    return {
      reply: aiReply,
      handledBy: "openai",
      success: true,
    };
  } catch (error: any) {
    console.error("[handleAgentTask]", error);
    return {
      reply:
        error?.message ||
        "Task completed, but response handling failed.",
      handledBy: "fallback",
      success: false,
    };
  }
}



