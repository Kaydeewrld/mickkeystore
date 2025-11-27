import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  employeeOperationsApi,
  AttendanceSearchParams,
  LeaveSearchParams,
  CreateLeaveRequest
} from '../../../../api/employeeOperationsApi';
import { CrossMessagingErrorResponse } from '@/api/crossMessagingApi';

// Query Keys
export const attendanceKeys = {
  all: ['attendance'] as const,
  lists: () => [...attendanceKeys.all, 'list'] as const,
  list: (params?: AttendanceSearchParams) => [...attendanceKeys.lists(), params] as const,
  currentDay: () => [...attendanceKeys.all, 'current-day'] as const,
  user: (userId: string, params?: { startDate?: string; endDate?: string }) => 
    [...attendanceKeys.all, 'user', userId, params] as const,
  stats: (params?: { startDate?: string; endDate?: string; userId?: string }) => 
    [...attendanceKeys.all, 'stats', params] as const,
};

export const leaveKeys = {
  all: ['leave'] as const,
  lists: () => [...leaveKeys.all, 'list'] as const,
  list: (params?: LeaveSearchParams) => [...leaveKeys.lists(), params] as const,
  detail: (leaveId: string) => [...leaveKeys.all, 'detail', leaveId] as const,
  user: (userId: string) => [...leaveKeys.all, 'user', userId] as const,
  stats: (params?: { startDate?: string; endDate?: string; userId?: string }) => 
    [...leaveKeys.all, 'stats', params] as const,
};

// ==================== ATTENDANCE QUERIES ====================

// Hook for current day attendance
export const useCurrentDayAttendance = () => {
  return useQuery({
    queryKey: attendanceKeys.currentDay(),
    queryFn: async () => {
      const response = await employeeOperationsApi.getCurrentDayAttendance();
      return response.data;
    },
  });
};

// Hook for user attendance records
export const useUserAttendance = (
  userId: string, 
  params?: { startDate?: string; endDate?: string }
) => {
  return useQuery({
    queryKey: attendanceKeys.user(userId, params),
    queryFn: async () => {
      const response = await employeeOperationsApi.getUserAttendance(userId, params);
      return response.data;
    },
    onError: (error: CrossMessagingErrorResponse) => {
      return error;
    },
    enabled: !!userId,
  });
};

// Hook for all attendance records (Admin only)
export const useAllAttendance = (params?: AttendanceSearchParams) => {
  const query = useQuery({
    queryKey: attendanceKeys.list(params),
    queryFn: async () => {
      const response = await employeeOperationsApi.getAllAttendance(params);
      return response.data;
    },
    onError: (error: CrossMessagingErrorResponse) => {
      
      return error
    },
  });

  return {
    attendance: query.data?.attendance || [],
    pagination: query.data?.pagination || null,
    loading: query.isLoading,
    error: query.error || null,
    refetch: query.refetch,
  };
};

// Hook for attendance statistics
export const useAttendanceStats = (
  params?: { startDate?: string; endDate?: string; userId?: string }
) => {
  return useQuery({
    queryKey: attendanceKeys.stats(params),
    queryFn: async () => {
      const response = await employeeOperationsApi.getAttendanceStats(params);
      return response.data;
    },
  });
};

// ==================== ATTENDANCE MUTATIONS ====================

// Hook for clock in
export const useClockInMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => employeeOperationsApi.clockIn(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
    },
  });
};

// Hook for clock out
export const useClockOutMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => employeeOperationsApi.clockOut(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
    },
  });
};

// Hook for updating break time
export const useUpdateBreakTimeMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ attendanceId, breakTime }: { attendanceId: string; breakTime: string }) => 
      employeeOperationsApi.updateBreakTime(attendanceId, breakTime),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
    },
  });
};

// Combined hook for attendance operations (for backward compatibility)
export const useAttendanceOperations = () => {
  const clockInMutation = useClockInMutation();
  const clockOutMutation = useClockOutMutation();
  const updateBreakTimeMutation = useUpdateBreakTimeMutation();

  return {
    clockIn: async () => {
      const result = await clockInMutation.mutateAsync();
      return result.data.attendance;
    },
    clockOut: async () => {
      const result = await clockOutMutation.mutateAsync();
      return result.data.attendance;
    },
    updateBreakTime: async (attendanceId: string, breakTime: string) => {
      const result = await updateBreakTimeMutation.mutateAsync({ attendanceId, breakTime });
      return result.data.attendance;
    },
    loading: clockInMutation.isPending || clockOutMutation.isPending || updateBreakTimeMutation.isPending,
    error: clockInMutation.error || clockOutMutation.error || updateBreakTimeMutation.error || null,
    clearError: () => {
      clockInMutation.reset();
      clockOutMutation.reset();
      updateBreakTimeMutation.reset();
    },
  };
};

// ==================== LEAVE QUERIES ====================

// Hook for all leave requests (Admin only)
export const useAllLeaveRequests = (params?: LeaveSearchParams) => {
  const query = useQuery({
    queryKey: leaveKeys.list(params),
    queryFn: async () => {
      const response = await employeeOperationsApi.getAllLeaveRequests(params);
      return response.data;
    },
  });

  return {
    leaveRequests: query.data?.leaveRequests || [],
    pagination: query.data?.pagination || null,
    loading: query.isLoading,
    error: query.error || null,
    refetch: query.refetch,
  };
};

// Hook for user leave requests
export const useUserLeaveRequests = (userId: string) => {
  const query = useQuery({
    queryKey: leaveKeys.user(userId),
    queryFn: async () => {
      const response = await employeeOperationsApi.getUserLeaveRequests(userId);
      return response.data;
    },
    onError: (error: CrossMessagingErrorResponse) => {
      return error;
    },
    enabled: !!userId,
  });

  return {
    leaveRequests: query.data?.leaveRequests || [],
    loading: query.isLoading,
      error: query.error || null,
    refetch: query.refetch,
  };
};

// Hook for single leave request
export const useLeaveRequest = (leaveId: string) => {
  const query = useQuery({
    queryKey: leaveKeys.detail(leaveId),
    queryFn: async () => {
      const response = await employeeOperationsApi.getLeaveRequestById(leaveId);
      return response.data;
    },
    enabled: !!leaveId,
  });

  return {
    leaveRequest: query.data?.leaveRequest || null,
    loading: query.isLoading,
    error: query.error || null,
    refetch: query.refetch,
  };
};

// Hook for leave statistics
export const useLeaveStats = (
  params?: { startDate?: string; endDate?: string; userId?: string }
) => {
  const query = useQuery({
    queryKey: leaveKeys.stats(params),
    queryFn: async () => {
      const response = await employeeOperationsApi.getLeaveStats(params);
      return response.data;
    },
  });

  return {
    stats: query.data?.data || null,
    loading: query.isLoading,
    error: query.error || null,
    refetch: query.refetch,
  };
};

// ==================== LEAVE MUTATIONS ====================

// Hook for creating leave request
export const useCreateLeaveRequestMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (leaveData: CreateLeaveRequest) => 
      employeeOperationsApi.createLeaveRequest(leaveData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.all });
    },
  });
};

// Hook for updating leave status
export const useUpdateLeaveStatusMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ leaveId, status }: { leaveId: string; status: 'Approved' | 'Rejected' }) => 
      employeeOperationsApi.updateLeaveStatus(leaveId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.all });
    },
  });
};

// Combined hook for leave operations (for backward compatibility)
export const useLeaveOperations = () => {
  const createMutation = useCreateLeaveRequestMutation();
  const updateStatusMutation = useUpdateLeaveStatusMutation();

  return {
    createLeaveRequest: async (leaveData: CreateLeaveRequest) => {
      const result = await createMutation.mutateAsync(leaveData);
      return result.data.leaveRequest;
    },
    updateLeaveStatus: async (leaveId: string, status: 'Approved' | 'Rejected') => {
      const result = await updateStatusMutation.mutateAsync({ leaveId, status });
      return result.data.leaveRequest;
    },
    loading: createMutation.isPending || updateStatusMutation.isPending,
    error: createMutation.error || updateStatusMutation.error || null,
    clearError: () => {
      createMutation.reset();
      updateStatusMutation.reset();
    },
  };
};

// ==================== EXPORT HOOKS ====================

// Hook for exporting attendance data
export const useExportAttendanceMutation = () => {
  return useMutation({
    mutationFn: async ({ 
      format = 'csv', 
      params 
    }: { 
      format?: 'csv' | 'excel'; 
      params?: AttendanceSearchParams 
    }) => {
      const response = await employeeOperationsApi.exportAttendance(format, params);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return true;
    },
  });
};

// Hook for exporting leave data
export const useExportLeaveRequestsMutation = () => {
  return useMutation({
    mutationFn: async ({ 
      format = 'csv', 
      params 
    }: { 
      format?: 'csv' | 'excel'; 
      params?: LeaveSearchParams 
    }) => {
      const response = await employeeOperationsApi.exportLeaveRequests(format, params);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `leave-requests.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return true;
    },
  });
};

// Legacy export hooks (for backward compatibility)
export const useAttendanceExport = () => {
  const mutation = useExportAttendanceMutation();

  return {
    exportAttendance: (format: 'csv' | 'excel' = 'csv', params?: AttendanceSearchParams) => 
      mutation.mutateAsync({ format, params }),
    loading: mutation.isPending,
    error: mutation.error || null,
    clearError: () => mutation.reset(),
  };
};

export const useLeaveExport = () => {
  const mutation = useExportLeaveRequestsMutation();

  return {
    exportLeaveRequests: (format: 'csv' | 'excel' = 'csv', params?: LeaveSearchParams) => 
      mutation.mutateAsync({ format, params }),
    loading: mutation.isPending,
    error: mutation.error || null,
    clearError: () => mutation.reset(),
  };
};
