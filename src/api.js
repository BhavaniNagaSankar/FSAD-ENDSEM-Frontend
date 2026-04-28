import axios from 'axios';

export const AUTH_TOKEN_STORAGE_KEY = 'edulib_token';

const api = axios.create({
  baseURL: 'http://localhost:8080'
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Optional example API usage based on existing frontend resource listing pages.
export const fetchResources = () => api.get('/api/resources');

export default api;