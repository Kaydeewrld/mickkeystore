import { useState, useEffect, useCallback, useMemo } from 'react';
import { tasksApi, Task, TaskStats } from '../api/tasksApi';

export interface UseEngineerTasksParams {
  status?: 'in process' | 'completed';
  task_type?: 'repairs' | 'others';
  page?: number;
  limit?: number;
}

export interface UseEngineerTasksReturn {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  pagination: {
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  } | null;
  refetch: () => Promise<void>;
  updateTaskStatus: (taskId: string, status: 'in process' | 'completed') => Promise<boolean>;
  clearError: () => void;
}

export const useEngineerTasks = (params?: UseEngineerTasksParams): UseEngineerTasksReturn => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  } | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: UseEngineerTasksParams = {};
    if (params.status !== undefined) cleanParams.status = params.status;
    if (params.task_type !== undefined) cleanParams.task_type = params.task_type;
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    
    return cleanParams;
  }, [params]);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await tasksApi.getMyTasks(stableParams);
      
      if (response.data && response.data.success && response.data.data) {
        setTasks(response.data.data);
        setPagination(response.data.pagination || null);
      } else {
        setError('Failed to fetch tasks');
      }
    } catch (err: unknown) {
      console.error('Error fetching engineer tasks:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const updateTaskStatus = useCallback(async (taskId: string, status: 'in process' | 'completed'): Promise<boolean> => {
    try {
      setError(null);
      
      const response = await tasksApi.updateTaskStatus(taskId, status);
      
      if (response.data && response.data.success) {
        // Update the task in the local state
        setTasks(prevTasks => 
          prevTasks.map(task => 
            task._id === taskId 
              ? { ...task, status }
              : task
          )
        );
        return true;
      } else {
        setError('Failed to update task status');
        return false;
      }
    } catch (err: unknown) {
      console.error('Error updating task status:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to update task status');
      return false;
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    error,
    pagination,
    refetch: fetchTasks,
    updateTaskStatus,
    clearError,
  };
};

export interface UseTaskStatsReturn {
  stats: TaskStats | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clearError: () => void;
}

export const useTaskStats = (params?: {
  startDate?: string;
  endDate?: string;
}): UseTaskStatsReturn => {
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.startDate !== undefined) cleanParams.startDate = params.startDate;
    if (params.endDate !== undefined) cleanParams.endDate = params.endDate;
    
    return cleanParams;
  }, [params]);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await tasksApi.getTaskStats(stableParams);
      
      if (response.data && response.data.success) {
        setStats(response.data.data);
      } else {
        setError('Failed to fetch task statistics');
      }
    } catch (err: unknown) {
      console.error('Error fetching task stats:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load task statistics');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats,
    clearError,
  };
};
