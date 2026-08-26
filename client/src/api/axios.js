import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', withCredentials: true });
api.interceptors.response.use((response) => response.data, (error) => Promise.reject(new Error(error.response?.data?.error || 'Request failed. Please try again.')));
export default api;
