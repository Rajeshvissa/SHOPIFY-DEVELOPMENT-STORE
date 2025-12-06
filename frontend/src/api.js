import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateShopifyConfig: (data) => api.put('/auth/shopify-config', data)
};

// Shopify API
export const shopifyAPI = {
  sync: () => api.post('/shopify/sync'),
  testConnection: (data) => api.post('/shopify/test-connection', data),
  setupWebhooks: () => api.post('/shopify/setup-webhooks')
};

// Analytics API
export const analyticsAPI = {
  getOverview: () => api.get('/analytics/overview'),
  getTopCustomers: (limit = 5) => api.get(`/analytics/top-customers?limit=${limit}`),
  getOrdersByDate: (startDate, endDate) => {
    let url = '/analytics/orders-by-date';
    if (startDate && endDate) {
      url += `?startDate=${startDate}&endDate=${endDate}`;
    }
    return api.get(url);
  },
  getRevenueTrend: (days = 30) => api.get(`/analytics/revenue-trend?days=${days}`),
  getProductPerformance: () => api.get('/analytics/product-performance'),
  getCustomerGrowth: (days = 30) => api.get(`/analytics/customer-growth?days=${days}`),
  getCustomEvents: (eventType) => {
    let url = '/analytics/custom-events';
    if (eventType) {
      url += `?eventType=${eventType}`;
    }
    return api.get(url);
  },
  getOrderStatus: () => api.get('/analytics/order-status')
};

export default api;
