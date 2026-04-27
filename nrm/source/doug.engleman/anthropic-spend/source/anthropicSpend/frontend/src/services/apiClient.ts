import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor: normalize errors
apiClient.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    let message = 'Unknown error';
    if (axios.isAxiosError(err)) {
      message = (err.response?.data as { error?: string })?.error ?? err.message ?? 'Unknown error';
    } else if (err instanceof Error) {
      message = err.message;
    }
    return Promise.reject(new Error(message));
  }
);
