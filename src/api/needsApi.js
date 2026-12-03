import apiClient from './apiClient';

export const needsApi = {
  async listCategories() {
    const res = await apiClient.get('/need-categories');
    return res?.data || [];
  },

  async listOrgNeeds(filters) {
    const res = await apiClient.get('/organization/needs', filters);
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

  async deleteNeed(id) {
    const res = await apiClient.delete(`/organization/needs/${id}`);
    return res?.data;
  },

  async submitNeed(id) {
    const res = await apiClient.post(`/organization/needs/${id}/submit`, {});
    return res?.data;
  },

  async resubmitNeed(id) {
    const res = await apiClient.post(`/organization/needs/${id}/resubmit`, {});
    return res?.data;
  },

  async completeNeed(id, remarks) {
    const res = await apiClient.post(`/organization/needs/${id}/complete`, { remarks });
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

  uploadFile(file, kind = 'image', onProgress) {
    return new Promise((resolve, reject) => {
      const endpoint = kind === 'document' ? '/uploads/document' : '/uploads/image';
      const baseUrl = apiClient.baseUrl || (import.meta.env.VITE_API_BASE_URL || 'https://knotnex-backend-389663780266.asia-south1.run.app/api/v1');
      const url = `${baseUrl.replace(/\/$/, '')}${endpoint}`;

      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.withCredentials = true;

      const token = apiClient.getToken?.();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && json.success !== false) {
            const fileUrl = json.data?.url || json.data?.fileUrl || json.url;
            if (!fileUrl) return reject(new Error('Upload succeeded without file URL'));
            resolve({
              url: fileUrl,
              name: file.name,
              size: file.size,
              mimeType: file.type,
            });
          } else {
            reject(new Error(json.error?.message || json.message || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error('Invalid upload server response'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during file upload'));

      const formData = new FormData();
      formData.append('file', file);
      xhr.send(formData);
    });
  },
};

export default needsApi;
