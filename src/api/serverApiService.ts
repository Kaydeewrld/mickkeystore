"use server";
import axios, { AxiosInstance } from 'axios';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://mickkystore.onrender.com/api';

/**
 * Server-side API service for use in Server Components and Server Actions
 * This handles authentication by reading cookies from next/headers
 */
export async function createServerApiService(): Promise<AxiosInstance> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('authToken')?.value;

    const instance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 300000,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    // Request interceptor - log outgoing requests
    instance.interceptors.request.use(
      (config) => {
        
        return config;
      },
      (error) => {
        console.error('❌ [Server API] Request Error:', {
          message: error.message,
          config: error.config ? {
            method: error.config.method,
            url: error.config.url,
            baseURL: error.config.baseURL,
          } : 'No config',
          stack: error.stack,
        });
        return Promise.reject(error);
      }
    );

    // Response interceptor - log responses and errors
    instance.interceptors.response.use(
      (response) => {
     
        return response;
      },
      (error) => {
        // Detailed error logging
        const errorDetails = {
          message: error.message,
          code: error.code,
          status: error.response?.status,
          statusText: error.response?.statusText,
          url: error.config?.url,
          method: error.config?.method?.toUpperCase(),
          baseURL: error.config?.baseURL,
          requestData: error.config?.data,
          responseData: error.response?.data,
          headers: error.response?.headers,
        };

        console.error('❌ [Server API] Response Error:', errorDetails);

        // Log additional context if available
        if (error.response) {
          console.error('📋 [Server API] Error Response Details:', {
            status: error.response.status,
            statusText: error.response.statusText,
            data: error.response.data,
            headers: error.response.headers,
          });
        } else if (error.request) {
          console.error('📋 [Server API] Request made but no response received:', {
            request: error.request,
          });
        } else {
          console.error('📋 [Server API] Error setting up request:', {
            message: error.message,
            stack: error.stack,
          });
        }

        return Promise.reject(error);
      }
    );

    // Log for debugging
    if (token) {
      console.log('✅ Server API service created with auth token');
    } else {
      console.warn('⚠️ Server API service created WITHOUT auth token');
    }

    return instance;
  } catch (error) {
    console.error('❌ Error creating server API service:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      error: error,
    });
    throw error;
  }
}

/**
 * Helper to get auth token from server-side cookies
 */
export async function getServerAuthToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get('authToken')?.value || null;
  } catch (error) {
    console.error('Error getting server auth token:', error);
    return null;
  }
}
