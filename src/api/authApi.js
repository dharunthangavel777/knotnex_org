import apiClient from './apiClient';

export const authApi = {
  /**
   * Independent Organization Web Portal Login using Organization ID / Email + Password.
   */
  async login({ identifier, password, rememberMe = true }) {
    const res = await apiClient.post('/auth/org/login', {
      identifier,
      password,
      rememberMe,
    });
    const payload = res?.data;
    if (payload?.tokens?.accessToken) {
      apiClient.setToken(payload.tokens.accessToken, { persist: rememberMe });
      if (payload.tokens.refreshToken) {
        apiClient.setRefreshToken(payload.tokens.refreshToken, { persist: rememberMe });
      }
      return payload;
    }
    throw new Error(res?.message || 'Unable to sign in. Please verify your credentials.');
  },

  /**
   * Validates the current independent web session (HTTP-only cookie or token).
   */
  async getSession() {
    const res = await apiClient.get('/auth/org/session');
    return res?.data || null;
  },

  /**
   * Fetches authoritative category & module permissions matrix from backend.
   */
  async getMyPermissions() {
    try {
      const res = await apiClient.get('/auth/my-permissions');
      return res?.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Refreshes the independent web session.
   */
  async refreshSession() {
    const refreshToken = apiClient.getRefreshToken();
    const res = await apiClient.post(
      '/auth/org/refresh',
      refreshToken ? { refreshToken } : {}
    );
    const payload = res?.data;
    if (payload?.tokens?.accessToken) {
      const persist = Boolean(localStorage.getItem('knotnex_refresh_token') || localStorage.getItem('knotnex_token'));
      apiClient.setToken(payload.tokens.accessToken, { persist });
      if (payload.tokens.refreshToken) {
        apiClient.setRefreshToken(payload.tokens.refreshToken, { persist });
      }
    }
    return payload || null;
  },

  /**
   * Forgot Password Step 1: Request 4-digit OTP.
   */
  async forgotPassword(email) {
    return apiClient.post('/auth/forgot-password', { email });
  },

  /**
   * Forgot Password Step 2: Verify 4-digit OTP.
   */
  async verifyForgotOtp(email, otp) {
    return apiClient.post('/auth/verify-forgot-otp', { email, otp });
  },

  /**
   * Forgot Password Step 3: Reset password with reset token.
   */
  async resetPassword(resetToken, newPassword) {
    return apiClient.post('/auth/reset-password', { resetToken, newPassword });
  },

  /**
   * Retrieves organization associated with current authenticated session.
   */
  async getMyOrganization() {
    try {
      const res = await apiClient.get('/users/me/organization');
      return res?.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Retrieves dashboard analytics stats.
   */
  async getOrgDashboard(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/dashboard`);
      return res?.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Retrieves events hosted by this organization.
   */
  async getOrgEvents(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/events`, { limit: 50 });
      return res?.data?.items || res?.data?.events || [];
    } catch {
      return [];
    }
  },

  /**
   * Retrieves jobs posted by this organization.
   */
  async getOrgJobs(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/jobs`, { limit: 50 });
      return res?.data?.items || res?.data?.jobs || [];
    } catch {
      return [];
    }
  },

  /**
   * Retrieves schemes managed by this organization.
   */
  async getOrgSchemes(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/schemes`, { limit: 50 });
      return res?.data?.items || res?.data?.schemes || [];
    } catch {
      return [];
    }
  },

  /**
   * Revokes server-side session, clears HTTP-only cookies, and clears local storage.
   */
  async logout() {
    const refreshToken = apiClient.getRefreshToken();
    try {
      await apiClient.post('/auth/org/logout', refreshToken ? { refreshToken } : {});
    } catch (_) {
      // Always clear client session state even if network call fails
    }
    apiClient.setToken(null);
    apiClient.setRefreshToken(null);
    try {
      localStorage.removeItem('knotnex_token');
      localStorage.removeItem('knotnex_refresh_token');
      localStorage.removeItem('knotnex_user');
      localStorage.removeItem('knotnex_org');
      sessionStorage.removeItem('knotnex_token');
      sessionStorage.removeItem('knotnex_refresh_token');
      sessionStorage.removeItem('knotnex_user');
      sessionStorage.removeItem('knotnex_org');
    } catch (_) {}
  },
};

export default authApi;
