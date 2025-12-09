import { useMemo, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { 
  tasksApi,
  Task,
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskSearchParams,
  TaskStats,
} from '../../../../api/tasksApi';
import { toast } from 'sonner';
import { AnalyticsErrorResponse } from '@/api/crossMessagingAnalyticsApi';
import { AxiosError } from 'axios';

// Hook for fetching all tasks with filtering and pagination
export const useTasks = (params?: TaskSearchParams) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks', stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getTasks(params);
      if (response.data.success) {
        return {
          tasks: response.data.data,
          pagination: response.data.pagination || null,
        };
      } else {
        throw new Error(response.data.message || 'Failed to fetch tasks');
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: (data as { tasks: Task[]; pagination: { current_page: number; total_pages: number; total_items: number; items_per_page: number } | null } | undefined)?.tasks || [], 
    loading, 
    error, 
    pagination: (data as { tasks: Task[]; pagination: { current_page: number; total_pages: number; total_items: number; items_per_page: number } | null } | undefined)?.pagination || null, 
    refetch 
  };
};

// Hook for fetching tasks assigned to the authenticated user
export const useMyTasks = (params?: { status?: 'in process' | 'completed'; task_type?: 'repairs' | 'others' }) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['my-tasks', stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getMyTasks(params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch my tasks');
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks as Task[] || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for fetching tasks assigned to a specific user
export const useTasksByUser = (userId: string, params?: { status?: 'in process' | 'completed'; task_type?: 'repairs' | 'others' }) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data : tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks-by-user', userId, stableParams] as const,
    queryFn: async () => {
      if (!userId) throw new Error('User ID is required');
      const response = await tasksApi.getTasksByUser(userId, params);
        return response.data.data as Task[];
    },
    onError: (error) => {
      console.error('Error fetching user tasks:', error);
      toast.error(((error as AxiosError).response?.data as { error: string }).error || 'Failed to fetch user tasks');
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for fetching a single task by ID
export const useTask = (taskId: string) => {
  const {
    data: task,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['task', taskId] as const,
    queryFn: async () => {
      if (!taskId) throw new Error('Task ID is required');
      const response = await tasksApi.getTaskById(taskId);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch task');
      }
    },
    enabled: !!taskId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    task: task || null, 
    loading, 
    error, 
    refetch 
  };
};

// Hook for task CRUD operations
export const useTaskOperations = () => {
  const queryClient = useQueryClient();

  const createTaskMutation = useMutation({
    mutationFn: async (taskData: CreateTaskRequest) => {
      const response = await tasksApi.createTask(taskData);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to create task');
      }
    },
    onSuccess: () => {
      // Invalidate all task-related queries
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-user'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-status'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-type'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-today'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-this-week'] });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, updateData }: { taskId: string; updateData: UpdateTaskRequest }) => {
      const response = await tasksApi.updateTask(taskId, updateData);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to update task');
      }
    },
    onSuccess: (data, variables) => {
      // Invalidate specific task and all task lists
      queryClient.invalidateQueries({ queryKey: ['task', variables.taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-user'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-status'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-type'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-today'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-this-week'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const response = await tasksApi.deleteTask(taskId);
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.message || 'Failed to delete task');
      }
    },
    onSuccess: (data, taskId) => {
      // Invalidate specific task and all task lists
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-user'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-status'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-type'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-today'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-this-week'] });
    },
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: 'in process' | 'completed' }) => {
      const response = await tasksApi.updateTaskStatus(taskId, status);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to update task status');
      }
    },
    onSuccess: (data, variables) => {
      // Invalidate specific task and all task lists
      queryClient.invalidateQueries({ queryKey: ['task', variables.taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-user'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-status'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-by-type'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-today'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-due-this-week'] });
    },
  });

  const createTask = async (taskData: CreateTaskRequest) => {
    return createTaskMutation.mutateAsync(taskData);
  };

  const updateTask = async (taskId: string, updateData: UpdateTaskRequest) => {
    return updateTaskMutation.mutateAsync({ taskId, updateData });
  };

  const deleteTask = async (taskId: string) => {
    return deleteTaskMutation.mutateAsync(taskId);
  };

  const updateTaskStatus = async (taskId: string, status: 'in process' | 'completed') => {
    return updateTaskStatusMutation.mutateAsync({ taskId, status });
  };

  const markAsCompleted = async (taskId: string) => {
    return updateTaskStatus(taskId, 'completed');
  };

  const markAsInProcess = async (taskId: string) => {
    return updateTaskStatus(taskId, 'in process');
  };

  const assignTask = async (taskId: string, userId: string) => {
    return updateTask(taskId, { user: userId });
  };

  const loading = 
    createTaskMutation.isPending || 
    updateTaskMutation.isPending || 
    deleteTaskMutation.isPending || 
    updateTaskStatusMutation.isPending;

  const error = 
    (createTaskMutation.error as Error | null)?.message || 
    (updateTaskMutation.error as Error | null)?.message || 
    (deleteTaskMutation.error as Error | null)?.message || 
    (updateTaskStatusMutation.error as Error | null)?.message || 
    null;

  const clearError = () => {
    createTaskMutation.reset();
    updateTaskMutation.reset();
    deleteTaskMutation.reset();
    updateTaskStatusMutation.reset();
  };

  return {
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    markAsCompleted,
    markAsInProcess,
    assignTask,
    loading,
    error,
    clearError,
  };
};

// Hook for task statistics
// export const useTaskStats = (params?: { startDate?: string; endDate?: string; userId?: string }) => {
//   const stableParams = useMemo(() => JSON.stringify(params), [params]);

//   const {
//     data: stats,
//     isLoading: loading,
//     error: queryError,
//     refetch,
//   } = useQuery({
//     queryKey: ['task-stats', stableParams] as const,
//     queryFn: async () => {
//       const response = await tasksApi.getTaskStats(params);
//       if (response.data.success) {
//         return response.data.data;
//       } else {
//         throw new Error(response.data.message || 'Failed to fetch task statistics');
//       }
//     },
//     staleTime: 1000 * 60 * 5,
//     gcTime: 1000 * 60 * 10,
//   } as UseQueryOptions);

//   const error = queryError ? (queryError as Error).message : null;

//   return { 
//     stats: stats as TaskStats | null, 
//     loading, 
//     error, 
//     refetch 
//   };
// };

// Hook for searching tasks with debounce
export const useTaskSearch = (searchTerm: string, params?: Omit<TaskSearchParams, 'search'>) => {
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  // Debounce the search term
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch: search,
  } = useQuery({
    queryKey: ['task-search', debouncedSearchTerm, stableParams] as const,
    queryFn: async () => {
      if (!debouncedSearchTerm.trim()) {
        return [];
      }
      const response = await tasksApi.searchTasks(debouncedSearchTerm, params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to search tasks');
      }
    },
    enabled: !!debouncedSearchTerm.trim(),
    staleTime: 1000 * 60 * 2, // 2 minutes for search results
    gcTime: 1000 * 60 * 5,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    search 
  };
};

// Hook for tasks by status
export const useTasksByStatus = (status: 'in process' | 'completed', params?: Omit<TaskSearchParams, 'status'>) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks-by-status', status, stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getTasksByStatus(status, params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch tasks by status');
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for tasks by type
export const useTasksByType = (taskType: 'repairs' | 'others', params?: Omit<TaskSearchParams, 'task_type'>) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks-by-type', taskType, stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getTasksByType(taskType, params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch tasks by type');
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for overdue tasks
export const useOverdueTasks = (params?: Omit<TaskSearchParams, 'status'>) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['overdue-tasks', stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getOverdueTasks(params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch overdue tasks');
      }
    },
    staleTime: 1000 * 60 * 3, // 3 minutes (shorter for time-sensitive data)
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for tasks due today
export const useTasksDueToday = (params?: Omit<TaskSearchParams, 'startDate' | 'endDate'>) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks-due-today', stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getTasksDueToday(params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch tasks due today');
      }
    },
    staleTime: 1000 * 60 * 3, // 3 minutes
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for tasks due this week
export const useTasksDueThisWeek = (params?: Omit<TaskSearchParams, 'startDate' | 'endDate'>) => {
  const stableParams = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: tasks,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks-due-this-week', stableParams] as const,
    queryFn: async () => {
      const response = await tasksApi.getTasksDueThisWeek(params);
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to fetch tasks due this week');
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  } as UseQueryOptions);

  const error = queryError ? (queryError as Error).message : null;

  return { 
    tasks: tasks || [], 
    loading, 
    error, 
    refetch 
  };
};

// Hook for exporting tasks data
export const useTaskExport = () => {
  const exportTasksMutation = useMutation({
    mutationFn: async ({ format, params }: { format: 'csv' | 'excel'; params?: TaskSearchParams }) => {
      const response = await tasksApi.exportTasks(format, params);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tasks.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return true;
    },
  });

  const exportTasks = async (format: 'csv' | 'excel' = 'csv', params?: TaskSearchParams) => {
    return exportTasksMutation.mutateAsync({ format, params });
  };

  return {
    exportTasks,
    loading: exportTasksMutation.isPending,
    error: (exportTasksMutation.error as Error | null)?.message || null,
    clearError: () => exportTasksMutation.reset(),
  };
};
