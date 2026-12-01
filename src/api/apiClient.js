/**
 * KnotNex Organization Platform — API Client
 * Connects to the KnotNex Node.js backend using independent web sessions
 * (HTTP-only cookies + Bearer access token + automatic refresh).
 */

const isLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.startsWith('192.168.') ||
    window.location.hostname.startsWith('10.'));

const PRIMARY_API_URL = isLocal
  ? (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1')
  : (import.meta.env.VITE_PROD_API_URL || 'https://knotnex-backend-389663780266.asia-south1.run.app/api/v1');

const FALLBACK_API_URL =
  import.meta.env.VITE_PROD_API_URL ||
  'https://knotnex-backend-389663780266.asia-south1.run.app/api/v1';

let currentBaseUrl = PRIMARY_API_URL;
let refreshPromise = null;

export const apiClient = {
  getBaseUrl() {
    return currentBaseUrl;
  },

  setBaseUrl(url) {
    currentBaseUrl = url;
  },

  getToken() {
    try {
      return (
        sessionStorage.getItem('knotnex_token') ||
        localStorage.getItem('knotnex_token') ||
        ''
      );
    } catch {
      return '';
    }
  },

  setToken(token, { persist = true } = {}) {
    try {
      if (token) {
        sessionStorage.setItem('knotnex_token', token);
        if (persist) {
          localStorage.setItem('knotnex_token', token);
        } else {
          localStorage.removeItem('knotnex_token');
        }
      } else {
        sessionStorage.removeItem('knotnex_token');
        localStorage.removeItem('knotnex_token');
      }
    } catch (e) {
      console.error('[apiClient] Failed to store token', e);
    }
  },

  getRefreshToken() {
    try {
      return (
        sessionStorage.getItem('knotnex_refresh_token') ||
        localStorage.getItem('knotnex_refresh_token') ||
        ''
      );
    } catch {
      return '';
    }
  },

  setRefreshToken(token, { persist = true } = {}) {
    try {
      if (token) {
        sessionStorage.setItem('knotnex_refresh_token', token);
        if (persist) {
          localStorage.setItem('knotnex_refresh_token', token);
        } else {
          localStorage.removeItem('knotnex_refresh_token');
        }
      } else {
        sessionStorage.removeItem('knotnex_refresh_token');
        localStorage.removeItem('knotnex_refresh_token');
      }
    } catch (e) {
      console.error('[apiClient] Failed to store refresh token', e);
    }
  },

  async tryRefreshSession() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      try {
        const refreshToken = this.getRefreshToken();
        const resp = await fetch(`${currentBaseUrl}/auth/org/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(refreshToken ? { refreshToken } : {}),
        });
        if (!resp.ok) return false;
        const json = await resp.json();
        const tokens = json?.data?.tokens;
        if (tokens?.accessToken) {
          const persist = Boolean(
            localStorage.getItem('knotnex_refresh_token') ||
              localStorage.getItem('knotnex_token')
          );
          this.setToken(tokens.accessToken, { persist });
          if (tokens.refreshToken) {
            this.setRefreshToken(tokens.refreshToken, { persist });
          }
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
    return refreshPromise;
  },

  async request(endpoint, options = {}, _retried = false) {
    const buildUrl = (base) =>
      endpoint.startsWith('http') ? endpoint : `${base}${endpoint}`;
    const token = this.getToken();

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const fetchOptions = {
      ...options,
      credentials: 'include',
      headers,
    };

    const isAuthEndpoint =
      endpoint.startsWith('/auth/org/login') ||
      endpoint.startsWith('/auth/org/refresh') ||
      endpoint.startsWith('/auth/org/logout') ||
      endpoint.startsWith('/auth/forgot-password') ||
      endpoint.startsWith('/auth/verify-forgot-otp') ||
      endpoint.startsWith('/auth/reset-password');

    try {
      const response = await fetch(buildUrl(currentBaseUrl), fetchOptions);

      const contentType = response.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (response.status === 401 && !_retried && !isAuthEndpoint) {
        const refreshed = await this.tryRefreshSession();
        if (refreshed) {
          return this.request(endpoint, options, true);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('knotnex:org-session-expired'));
        }
      }

      if (!response.ok) {
        const errorMsg =
          data && data.message ? data.message : `HTTP ${response.status}`;
        const err = new Error(errorMsg);
        err.status = response.status;
        err.code = data?.code || data?.error?.code;
        err.data = data;
        throw err;
      }

      return data;
    } catch (primaryErr) {
      if (primaryErr.status) {
        throw primaryErr;
      }
      if (currentBaseUrl !== FALLBACK_API_URL && !endpoint.startsWith('http')) {
        try {
          console.info(
            `[apiClient] ${currentBaseUrl} unreachable, falling back to ${FALLBACK_API_URL}`
          );
          const fallbackResp = await fetch(
            buildUrl(FALLBACK_API_URL),
            fetchOptions
          );

          const contentType = fallbackResp.headers.get('content-type');
          let data = null;
          if (contentType && contentType.includes('application/json')) {
            data = await fallbackResp.json();
          } else {
            data = await fallbackResp.text();
          }

          if (fallbackResp.ok) {
            currentBaseUrl = FALLBACK_API_URL;
            return data;
          }

          const errorMsg =
            data && data.message ? data.message : `HTTP ${fallbackResp.status}`;
          const err = new Error(errorMsg);
          err.status = fallbackResp.status;
          err.code = data?.code;
          err.data = data;
          throw err;
        } catch (fallbackErr) {
          if (fallbackErr.status) throw fallbackErr;
        }
      }

      console.warn(
        `[apiClient] Request to ${endpoint} failed:`,
        primaryErr.message
      );
      throw primaryErr;
    }
  },

  get(endpoint, queryParams = {}) {
    const query = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        query.append(key, value);
      }
    });
    const queryString = query.toString();
    const fullEndpoint = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(fullEndpoint, { method: 'GET' });
  },

  post(endpoint, body = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  patch(endpoint, body = {}) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  async uploadFile(file, folder = 'gallery') {
    const formData = new FormData();
    formData.append('file', file);
    if (folder) formData.append('folder', folder);

    const token = this.getToken();
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const endpoint = '/uploads/image';
    const buildUrl = (base) =>
      endpoint.startsWith('http') ? endpoint : `${base}${endpoint}`;

    try {
      const response = await fetch(buildUrl(currentBaseUrl), {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || `Upload failed (${response.status})`);
      }
      return data?.data?.url || data?.url;
    } catch (err) {
      if (currentBaseUrl !== FALLBACK_API_URL) {
        try {
          const fallbackResp = await fetch(buildUrl(FALLBACK_API_URL), {
            method: 'POST',
            credentials: 'include',
            headers,
            body: formData,
          });
          const data = await fallbackResp.json();
          if (fallbackResp.ok) {
            return data?.data?.url || data?.url;
          }
        } catch (_) {}
      }
      throw err;
    }
  },

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },
};

export default apiClient;
