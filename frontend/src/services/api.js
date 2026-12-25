import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('canteen_token') || localStorage.getItem('canteen_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.response?.data?.error?.code === 'TOKEN_EXPIRED') {
      sessionStorage.removeItem('canteen_token');
      localStorage.removeItem('canteen_token');
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(err) {
  return err?.response?.data?.error?.message || err?.message || 'An unexpected error occurred.';
}

export default api;
