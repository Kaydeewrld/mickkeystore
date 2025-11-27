import { api } from './apiService';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Types for Payroll Management
export interface PayrollRecord {
  _id: string;
  userId: string;
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
    name: string;
    staffId: string;
    email: string;
  };
  employeeName: string;
  salaryAccount: string;
  bank: string;
  baseSalary: number;
  deductions: number;
  bonus: number;
  netSalary: number;
  status: 'Sent' | 'Pending' | 'Failed';
  month: string; // Format: "YYYY-MM"
  createdAt: string;
  updatedAt: string;
}

export interface CreatePayrollRequest {
  userId: string;
  employeeName: string;
  salaryAccount: string;
  bank: string;
  baseSalary: number;
  deductions: number;
  bonus: number;
  status?: 'Sent' | 'Pending' | 'Failed';
  month?: string;
}

export interface UpdatePayrollRequest {
  employeeName?: string;
  salaryAccount?: string;
  bank?: string;
  baseSalary?: number;
  deductions?: number;
  bonus?: number;
  status?: 'Sent' | 'Pending' | 'Failed';
}

export interface PayrollResponse {
  success: boolean;
  message: string;
  payroll: PayrollRecord;
}

export interface PayrollListResponse {
  success: boolean;
  message: string;
  payrolls: PayrollRecord[];
  pagination?: {
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  };
}

export interface PayrollSearchParams {
  month?: string;
  status?: 'Sent' | 'Pending' | 'Failed';
  userId?: string;
  page?: number;
  limit?: number;
}

// Payroll API
export const payrollApi = {
  // Get all payroll records
  getAllPayrolls: async (params?: PayrollSearchParams) => {
    const queryParams = new URLSearchParams();
    
    if (params?.month) queryParams.append('month', params.month);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.userId) queryParams.append('userId', params.userId);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const url = `/payroll${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return api.get<PayrollListResponse>(url);
  },

  // Get payroll by ID
  getPayrollById: async (payrollId: string) => {
    return api.get<PayrollResponse>(`/payroll/${payrollId}`);
  },

  // Create a new payroll record
  createPayroll: async (payrollData: CreatePayrollRequest) => {
    return api.post<PayrollResponse>('/payroll', payrollData);
  },

  // Update a payroll record
  updatePayroll: async (payrollId: string, payrollData: UpdatePayrollRequest) => {
    return api.put<PayrollResponse>(`/payroll/${payrollId}`, payrollData);
  },

  // Delete a payroll record
  deletePayroll: async (payrollId: string) => {
    return api.delete<{ success: boolean; message: string }>(`/payroll/${payrollId}`);
  },

  // Send payroll (mark as sent)
  sendPayroll: async (payrollId: string) => {
    return api.post<PayrollResponse>(`/payroll/${payrollId}/send`, {});
  },

  // Get payroll statistics
  getPayrollStats: async (params?: { month?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.month) queryParams.append('month', params.month);
    
    const url = `/payroll/stats${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return api.get<{
      success: boolean;
      message: string;
      data: {
        totalPayrolls: number;
        totalBaseSalary: number;
        totalDeductions: number;
        totalBonus: number;
        totalNetSalary: number;
        sentCount: number;
        pendingCount: number;
        failedCount: number;
      };
    }>(url);
  },

  // Export payroll data
  exportPayroll: async (format: 'csv' | 'excel' = 'csv', params?: PayrollSearchParams) => {
    const queryParams = new URLSearchParams();
    queryParams.append('format', format);
    
    if (params?.month) queryParams.append('month', params.month);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.userId) queryParams.append('userId', params.userId);

    const url = `/payroll/export${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return api.get<Blob>(url, { responseType: 'blob' });
  }
};

// React Query Keys
export const payrollKeys = {
  all: ['payrolls'] as const,
  lists: () => [...payrollKeys.all, 'list'] as const,
  list: (params?: PayrollSearchParams) => [...payrollKeys.lists(), params] as const,
  details: () => [...payrollKeys.all, 'detail'] as const,
  detail: (id: string) => [...payrollKeys.details(), id] as const,
  stats: (params?: { month?: string }) => [...payrollKeys.all, 'stats', params] as const,
};

// React Query Hooks

// Get all payrolls
export const usePayrollsQuery = (params?: PayrollSearchParams) => {
  return useQuery({
    queryKey: payrollKeys.list(params),
    queryFn: async () => {
      const response = await payrollApi.getAllPayrolls(params);
      return response.data;
    },
  });
};

// Get payroll by ID
export const usePayrollQuery = (payrollId: string) => {
  return useQuery({
    queryKey: payrollKeys.detail(payrollId),
    queryFn: async () => {
      const response = await payrollApi.getPayrollById(payrollId);
      return response.data;
    },
    enabled: !!payrollId,
  });
};

// Get payroll stats
export const usePayrollStatsQuery = (params?: { month?: string }) => {
  return useQuery({
    queryKey: payrollKeys.stats(params),
    queryFn: async () => {
      const response = await payrollApi.getPayrollStats(params);
      return response.data;
    },
  });
};

// Create payroll mutation
export const useCreatePayrollMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payrollData: CreatePayrollRequest) => payrollApi.createPayroll(payrollData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: payrollKeys.all });
    },
  });
};

// Update payroll mutation
export const useUpdatePayrollMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ payrollId, payrollData }: { payrollId: string; payrollData: UpdatePayrollRequest }) =>
      payrollApi.updatePayroll(payrollId, payrollData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: payrollKeys.all });
    },
  });
};

// Delete payroll mutation
export const useDeletePayrollMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payrollId: string) => payrollApi.deletePayroll(payrollId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: payrollKeys.all });
    },
  });
};

// Send payroll mutation
export const useSendPayrollMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payrollId: string) => payrollApi.sendPayroll(payrollId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: payrollKeys.all });
    },
  });
};

