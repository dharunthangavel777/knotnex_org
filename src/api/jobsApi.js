import apiClient from './apiClient';

export const jobsApi = {
  /**
   * Fetch paginated jobs for an organization
   */
  async getOrgJobs(orgId, params = {}) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/jobs`, {
        page: params.page || 1,
        limit: params.limit || 50,
        ...params,
      });
      return res?.data?.items || res?.data?.jobs || res?.data || [];
    } catch {
      const res = await apiClient.get('/jobs', {
        org_id: orgId,
        page: params.page || 1,
        limit: params.limit || 50,
        ...params,
      });
      return res?.data?.items || res?.data?.jobs || res?.data || [];
    }
  },

  /**
   * Fetch single job details by ID
   */
  async getJobById(jobId) {
    const res = await apiClient.get(`/jobs/${jobId}`);
    return res?.data || null;
  },

  /**
   * Create a new job opportunity
   */
  async createJob(jobData) {
    const res = await apiClient.post('/jobs', jobData);
    return res?.data || res;
  },

  /**
   * Update an existing job opportunity
   */
  async updateJob(jobId, updateData) {
    const res = await apiClient.patch(`/jobs/${jobId}`, updateData);
    return res?.data || res;
  },

  /**
   * Delete a job opportunity
   */
  async deleteJob(jobId) {
    return await apiClient.delete(`/jobs/${jobId}`);
  },

  /**
   * Fetch applications for a specific job
   */
  async getJobApplications(jobId) {
    if (!jobId) return [];
    try {
      const res = await apiClient.get(`/jobs/${jobId}/applications`);
      const list = res?.data?.items || res?.data || [];
      if (!Array.isArray(list)) return [];
      return list.filter((a) => !a.job_id && !a.jobId ? true : String(a.job_id || a.jobId) === String(jobId));
    } catch {
      return [];
    }
  },

  /**
   * Fetch applicant user & profile details (education, skills, bio, location)
   */
  async getApplicantProfile(userId) {
    if (!userId) return null;
    try {
      const res = await apiClient.get(`/users/${userId}`);
      const data = res?.data?.user || res?.data || null;
      if (data) return data;
    } catch {
      // Fallback to /profiles/:userId below
    }
    try {
      const res = await apiClient.get(`/profiles/${userId}`);
      return res?.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Update candidate application stage
   */
  async updateApplicationStage(jobId, applicationId, stage, reviewerNotes = '') {
    try {
      const res = await apiClient.patch(`/jobs/${jobId}/applications/${applicationId}/stage`, {
        stage,
        reviewerNotes,
      });
      return res?.data || res;
    } catch {
      const res = await apiClient.patch(`/applications/${applicationId}/stage`, {
        stage,
        reviewerNotes,
      });
      return res?.data || res;
    }
  },

  /**
   * Fetch all job applications across the entire organization
   */
  async getOrgJobApplications(orgId, params = {}) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/job-applications`, params);
      return res?.data?.items || res?.data || [];
    } catch {
      return [];
    }
  },
};

export default jobsApi;
