export const salesforceTools = {
  listLeads: async () => 'Fetched Salesforce Leads',
  createLead: async (data: any) => `Created lead with ${JSON.stringify(data)}`,
};
