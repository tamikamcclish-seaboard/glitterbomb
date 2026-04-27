import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  headers: { 'Content-Type': 'application/json' },
});

// Global 401 interceptor — redirect to SWA login
apiClient.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      window.location.href = '/.auth/login/aad';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
