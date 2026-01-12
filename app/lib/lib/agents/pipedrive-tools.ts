import { pdFetch } from '@/lib/pipedriveClient';

export const pipedriveTools = {
  async listDeals(userId: string) {
    const r = await pdFetch(userId, 'deals');
    return r.data.map((d: any) => `${d.title} - $${d.value}`).join('\n');
  },
  async createDeal(userId: string, title: string, value: number) {
    const r = await pdFetch(userId, 'deals', 'POST', { title, value });
    return ` Deal created: ${r.data.title}`;
  },
  async updateDealStage(userId: string, id: number, stage_id: number) {
    const r = await pdFetch(userId, `deals/${id}`, 'PUT', { stage_id });
    return `Deal ${r.data.title} moved successfully.`;
  },
};
