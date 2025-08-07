import axios from 'axios';

// API Configuration for ethnode-backend
export const API_BASE_URL = 'https://ethnode-backend.onrender.com';
export const ADMIN_KEY = 'dev-key-change-me';

// Enhanced axios instance with proper configuration
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 second timeout for slow backend responses
  headers: {
    'Content-Type': 'application/json',
  }
});

// Request interceptor for logging and auth
apiClient.interceptors.request.use(
  (config) => {
    console.log(`🌐 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('❌ API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('❌ API Response Error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      data: error.response?.data
    });
    return Promise.reject(error);
  }
);

// API endpoints
export const API_ENDPOINTS = {
  // Nodes
  NODES: '/nodes',
  NODE_BY_ID: (id: string) => `/nodes/${id}`,
  
  // Users
  USERS_UPSERT: '/users/upsert',
  USER_BY_MACHINE_ID: (machineId: string) => `/users/${machineId}`,
  
  // Admin endpoints
  ADMIN_UPDATE_USER: '/admin/users/update',
  ADMIN_UPDATE_NODE: '/admin/nodes/update',
  ADMIN_LIST_USERS: '/admin/users/list',
} as const;

// Helper functions for admin requests
export const adminRequest = (data: any) => ({
  ...data,
  headers: {
    ...data.headers,
    'x-admin-key': ADMIN_KEY
  }
});

// Gas fee management functions
export const updateUserGasFee = async (machineId: string, gasFee: number = 0.005) => {
  return apiClient.post(API_ENDPOINTS.ADMIN_UPDATE_USER, {
    machineId,
    patch: {
      gasFee,
      gasPaid: false
    }
  }, {
    headers: {
      'x-admin-key': ADMIN_KEY
    }
  });
};

// Payment status management
export const resetPaymentStatus = async (machineId: string) => {
  return apiClient.post(API_ENDPOINTS.ADMIN_UPDATE_USER, {
    machineId,
    patch: {
      paymentStatus: false,
      gasFee: 0.005,
      gasPaid: false
    }
  }, {
    headers: {
      'x-admin-key': ADMIN_KEY
    }
  });
};

export default apiClient;
