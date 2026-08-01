/**
 * axiosInstance.ts
 *
 * A pre-configured Axios instance that:
 *  1. Attaches the JWT token to every request automatically.
 *  2. Intercepts 401 responses and redirects to /Login,
 *     clearing stale tokens so the user doesn't get stuck.
 *
 * Usage: import api from '../lib/axiosInstance';
 *        api.get('/api/dentists/patients/123');
 */
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// ── Request interceptor: inject Bearer token ──────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (token) {
    const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    config.headers = config.headers ?? {};
    config.headers.authorization = bearer;
  }
  return config;
});

// ── Response interceptor: handle token expiry globally ───────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is expired or invalid — clear storage and redirect to Login
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      // Use window.location so we work outside React's router context too
      if (!window.location.pathname.includes('/Login')) {
        window.location.href = '/Login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
