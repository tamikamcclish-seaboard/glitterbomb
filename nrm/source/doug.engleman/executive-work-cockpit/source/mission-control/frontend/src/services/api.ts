import axios from 'axios'

/**
 * Axios instance configured for the Work Cockpit API.
 * baseURL is '' so that the SWA CLI proxies /api/* requests correctly.
 */
export const api = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Response error interceptor — extract message from problem details
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const detail =
      error.response?.data?.detail ??
      error.response?.data?.title ??
      error.message ??
      'An unexpected error occurred'

    if (status === 401) {
      // Redirect to SWA login if session expired
      window.location.href = '/.auth/login/aad?post_login_redirect_uri=' +
        encodeURIComponent(window.location.pathname)
      return Promise.reject(error)
    }

    return Promise.reject(new Error(`${status ?? 'Network error'}: ${detail}`))
  }
)
