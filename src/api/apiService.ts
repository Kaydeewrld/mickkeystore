import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// Request deduplication map to prevent multiple simultaneous calls to the same endpoint
const pendingRequests = new Map<string, Promise<InternalAxiosRequestConfig>>();

// Function to clear all pending requests
export const clearPendingRequests = () => {
  pendingRequests.clear();
  console.log('🧹 Cleared all pending requests');
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://mickkystore.onrender.com/api';


const apiService: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000, // Increased timeout to 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});


apiService.interceptors.request.use(
  (config) => {
    // Create a unique key for request deduplication - handle undefined/null values properly
    const params = config.params || {};
    const data = config.data || {};
    
    // Sort params to ensure consistent key generation
    const sortedParams = Object.keys(params).sort().reduce((result, key) => {
      result[key] = params[key];
      return result;
    }, {} as Record<string, unknown>);
    
    const requestKey = `${config.method?.toUpperCase()}_${config.url}_${JSON.stringify(sortedParams)}_${JSON.stringify(data)}`;
    
    // Check if this request is already pending
    if (pendingRequests.has(requestKey)) {
      console.log('🔄 Deduplicating request:', requestKey);
      return pendingRequests.get(requestKey)!;
    }
  
    const token = typeof window !== 'undefined' 
      ? localStorage.getItem('authToken') 
      : null;
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('API Request with token:', {
        url: config.url,
        method: config.method,
        hasToken: !!token,
        tokenLength: token.length
      });
    } else {
      console.warn(' API Request without token:', {
        url: config.url,
        method: config.method
      });
    }
    
    // Create a proper promise for the request
    const requestPromise = Promise.resolve(config);
    pendingRequests.set(requestKey, requestPromise);
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


apiService.interceptors.response.use(
  (response: AxiosResponse) => {
    // Clean up pending request with consistent key generation
    const params = response.config.params || {};
    const data = response.config.data || {};
    
    const sortedParams = Object.keys(params).sort().reduce((result, key) => {
      result[key] = params[key];
      return result;
    }, {} as Record<string, unknown>);
    
    const requestKey = `${response.config.method?.toUpperCase()}_${response.config.url}_${JSON.stringify(sortedParams)}_${JSON.stringify(data)}`;
    pendingRequests.delete(requestKey);
    
    console.log(' API Response success:', {
      url: response.config.url,
      status: response.status,
      data: JSON.stringify(response.data, null, 2)
    });
    return response;
  },
  (error) => {
    // Clean up pending request on error with consistent key generation
    if (error.config) {
      const params = error.config.params || {};
      const data = error.config.data || {};
      
      const sortedParams = Object.keys(params).sort().reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {} as Record<string, unknown>);
      
      const requestKey = `${error.config.method?.toUpperCase()}_${error.config.url}_${JSON.stringify(sortedParams)}_${JSON.stringify(data)}`;
      pendingRequests.delete(requestKey);
    }
    
    console.error(' API Response error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data ? JSON.stringify(error.response.data, null, 2) : 'No data'
    });
  
    if (error.response?.status === 401) {
      console.warn(' 401 Unauthorized - Redirecting to login');
      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        setTimeout(() => {
          window.location.href = '/login';
        }, 50000);
      }
    }
    
    if (!error.response) {
      console.error(' Network Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);


export const api = {
  get: <T = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> =>
    apiService.get(url, config),
  
  post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> =>
    apiService.post(url, data, config),
  
  put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> =>
    apiService.put(url, data, config),
  
  patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> =>
    apiService.patch(url, data, config),
  
  delete: <T = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> =>
    apiService.delete(url, config),
};

// Minimal authService placeholder - intentionally inert.
// Keep these methods if other modules import authService; they no-op now.
export const authService = {
  setToken: (token: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('authToken', token);
      console.log(' Token stored in localStorage:', {
        tokenLength: token.length,
        firstChars: token.substring(0, 20) + '...'
      });
    }
  },
  
  getToken: (): string | null => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      console.log('🔍 Getting token from localStorage:', {
        hasToken: !!token,
        tokenLength: token?.length || 0
      });
      return token;
    }
    return null;
  },
  
  removeToken: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');
    }
    // Clear pending requests when logging out
    clearPendingRequests();
  },
  
  setUserData: (userData: Record<string, unknown>) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('userData', JSON.stringify(userData));
      console.log('👤 User data stored in localStorage:', userData);
    }
  },
  
  getUserData: (): Record<string, unknown> | null => {
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('userData');
      const parsed = userData ? JSON.parse(userData) : null;
      console.log('👤 Getting user data from localStorage:', {
        hasUserData: !!parsed,
        userData: parsed
      });
      return parsed;
    }
    return null;
  },
  
  isAuthenticated: (): boolean => {
    return !!authService.getToken();
  },
  
  // Get user's branch ID for API calls
  getUserBranch: (): string | null => {
    const userData = authService.getUserData();
    return (userData as { branch?: string })?.branch || null;
  },
  
  // Get user's role for authorization
  getUserRole: (): string | null => {
    const userData = authService.getUserData();
    return (userData as { role?: string })?.role || null;
  },
  
  // Check if user has specific role
  hasRole: (role: string): boolean => {
    const userRole = authService.getUserRole();
    return userRole === role;
  },
  
  // Check if user has any of the specified roles
  hasAnyRole: (roles: string[]): boolean => {
    const userRole = authService.getUserRole();
    return roles.includes(userRole || '');
  },
};

export default apiService;
