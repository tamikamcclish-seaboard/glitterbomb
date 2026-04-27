import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  config.headers['X-Correlation-Id'] = globalThis.crypto.randomUUID();
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error)) {
      console.error(`[API] ${error.config?.method?.toUpperCase()} ${error.config?.url} -> ${error.response?.status}`);
    }
    return Promise.reject(error);
  },
);

export default apiClient;
