import apiClient from './apiClient';

export const needsApi = {
  async listOrgNeeds(status) {
    const query = status && status !== 'ALL' ? { status } : undefined;
    const res = await apiClient.get('/organization/needs', query);
    return res?.data || [];
  },

  async createNeed(payload) {
    const res = await apiClient.post('/organization/needs', payload);
    return res?.data;
  },

  async updateNeed(id, payload) {
    const res = await apiClient.put(`/organization/needs/${id}`, payload);
    return res?.data;
  },

  async submitNeed(id) {
    const res = await apiClient.post(`/organization/needs/${id}/submit`, {});
    return res?.data;
  },

  async listContributions(needId) {
    const res = await apiClient.get(`/organization/needs/${needId}/contributions`);
    return res?.data || [];
  },

  async verifyContribution(needId, contributionId, status, orgNotes) {
    const res = await apiClient.patch(
      `/organization/needs/${needId}/contributions/${contributionId}/verify`,
      { status, orgNotes }
    );
    return res?.data;
  },

  async closeNeed(id, remarks) {
    const res = await apiClient.post(`/organization/needs/${id}/close`, { remarks });
    return res?.data;
  },
};

export default needsApi;
