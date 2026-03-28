import axios from 'axios';

const baseURL = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') + '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = import.meta.env.BASE_URL + 'login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
