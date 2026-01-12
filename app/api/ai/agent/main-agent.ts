// src/app/api/ai/agent/main-agent.ts
import { pipedriveTools } from './tools/pipedrive-tools';
import { salesforceTools } from './tools/salesforce-tools';
import { googleTools } from './tools/google-tools';

type Tool = {
  name: string;
  description: string;
  execute: (...args: any[]) => Promise<any> | any;
};

export const tools: Tool[] = [];


Object.entries(pipedriveTools).forEach(([name, fn]) => {
  const toolName = name.startsWith('pipedrive_') ? name : `pipedrive_${name}`;
  tools.push({
    name: toolName,
    description: `Execute ${toolName.replace(/_/g, ' ')} using Pipedrive APIs`,
    execute: fn as (...args: any[]) => Promise<any> | any,
  });
});



Object.entries(salesforceTools).forEach(([name, fn]) => {
  tools.push({
    name: `salesforce_${name}`,
    description: `Execute ${name.replace(/([A-Z])/g, ' $1')} on Salesforce`,
    execute: fn as (...args: any[]) => Promise<any> | any,
  });
});

// 🔗 Register Google tools
Object.entries(googleTools).forEach(([name, fn]) => {
  tools.push({
    name: `google_${name}`,
    description: `Execute ${name.replace(/([A-Z])/g, ' $1')} using Google APIs`,
    execute: fn as (...args: any[]) => Promise<any> | any,
  });
});


export default tools;
