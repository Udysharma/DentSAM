import axios from 'axios';

const normalizeBase = (url: string): string => url.trim().replace(/\/+$/, '');

const getFallbackApiUrl = (): string => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return 'https://dentsam-backend.onrender.com';
  }
  return 'http://localhost:4001';
};

const getFallbackAiUrl = (): string => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return 'https://sharmauday608--dentsam-ai-fastapi-app.modal.run';
  }
  return 'http://localhost:4002';
};

export const API_BASE_URL = normalizeBase(
  import.meta.env.VITE_API_BASE_URL || getFallbackApiUrl()
);

export const AI_BASE_URL = normalizeBase(
  import.meta.env.VITE_AI_BASE_URL || getFallbackAiUrl()
);

export const apiUrl = (path: string): string =>
  `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

export const aiUrl = (path: string): string =>
  `${AI_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

// ── Axios instance with silent token refresh ──────────────────────────────────
// All authenticated API calls should use this instance instead of plain axios.
// When a 401 is received (expired access token), the interceptor:
//   1. Calls POST /api/auth/refresh (cookie is sent automatically by the browser)
//   2. Stores the new access token in sessionStorage
//   3. Retries the original request with the new token
// If the refresh also fails (cookie expired / revoked), the user is redirected to /Login.
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // needed so the HttpOnly refresh_token cookie is sent
});

// Attach the stored access token to every outgoing request
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token') || localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// Flag to prevent multiple concurrent refresh calls
let isRefreshing = false;
let pendingRequests: Array<(token: string) => void> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only intercept 401s that have not already been retried
    if (error.response?.status !== 401 || originalRequest._retried) {
      return Promise.reject(error);
    }

    // Don't retry the refresh or logout endpoints themselves
    const skipUrls = ['/api/auth/refresh', '/api/auth/logout', '/api/auth/signin'];
    if (skipUrls.some((u) => originalRequest.url?.includes(u))) {
      return Promise.reject(error);
    }

    originalRequest._retried = true;

    if (isRefreshing) {
      // Queue the request until the in-flight refresh completes
      return new Promise((resolve) => {
        pendingRequests.push((newToken: string) => {
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          resolve(api(originalRequest));
        });
      });
    }

    isRefreshing = true;
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/api/auth/refresh`,
        {},
        { withCredentials: true }
      );
      const newToken: string = data.token;

      // Store in both places to match wherever the app originally stored it
      sessionStorage.setItem('token', newToken);
      localStorage.setItem('token', newToken);

      // Flush the queue
      pendingRequests.forEach((cb) => cb(newToken));
      pendingRequests = [];

      originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch {
      // Refresh failed — session is fully expired; clear everything and redirect
      sessionStorage.removeItem('token');
      localStorage.removeItem('token');
      pendingRequests = [];
      window.location.href = '/Login';
      return Promise.reject(error);
    } finally {
      isRefreshing = false;
    }
  }
);

