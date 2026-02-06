import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Mock user ID for demo (in production, use JWT auth)
const MOCK_USER_ID = 'demo-user-123';

// Interceptor to add userId header
api.interceptors.request.use((config) => {
  config.headers['userId'] = MOCK_USER_ID;
  return config;
});

export default api;