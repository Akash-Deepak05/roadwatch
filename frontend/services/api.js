/**
 * services/api.js
 *
 * Central Axios instance with:
 *   - baseURL from env
 *   - withCredentials: true  → sends the HTTP-only cookie on every request
 *   - Response interceptor   → redirects to /login on 401 globally
 *
 * WHY Axios over fetch?
 *   - Automatic JSON parsing
 *   - Request/response interceptors
 *   - Consistent error handling
 *   - Built-in request cancellation
 */
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // send HTTP-only cookie cross-origin
  headers: { 'Content-Type': 'application/json' },
});

// ── Response interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If the server returns 401 and we're in the browser, go to login
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const isAuthRoute = window.location.pathname.startsWith('/login') ||
                          window.location.pathname.startsWith('/register');
      if (!isAuthRoute) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
