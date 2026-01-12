// src/services/SmartAIService.ts
import { handleGmailSend } from "@/app/api/ai/agent/services/googleService";
import { pipedriveTools } from "@/app/api/ai/agent/tools/pipedrive-tools";

interface Decision {
  service: string;
  action: string;
  confidence: string;
  extracted_data: any;
}

export const SmartAIService = {
  async executeDecision(userId: string, decision: Decision) {
    try {
      const { service, action, extracted_data } = decision;

      if (service === "gmail" && action === "create") {
        const { recipient, message } = extracted_data;
        return await handleGmailSend(userId, recipient, message);
      }

      if (service === "pipedrive" && action === "create") {
        return await pipedriveTools.pipedrive_create_deal({ ...extracted_data, userId });
      }

      // Add more services here (calendar, drive, docs, sheets, tasks, etc.)
      return { success: false, message: `Service ${service} not implemented` };
    } catch (err: any) {
      return { success: false, message: err.message || "Failed to execute decision" };
    }
  },
};
