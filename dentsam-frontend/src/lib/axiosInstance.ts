/**
 * axiosInstance.ts
 *
 * Re-exports the configured silent-refresh Axios instance from config/api.ts
 * so all authenticated workspace requests share token injection,
 * withCredentials cookies, and automatic refresh retry.
 */
import { api } from '../config/api';

export default api;
