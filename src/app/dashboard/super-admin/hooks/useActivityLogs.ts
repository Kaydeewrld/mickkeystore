import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  activityLogsApi, 
  ActivityLog, 
  ActivityLogsResponse, 
  ActivityLogsSummary,
  ActivityLogsSearchParams 
} from '../../../../api/activityLogsApi';

// Hook for getting activity logs with filtering and pagination
export const useActivityLogs = (params?: ActivityLogsSearchParams) => {
  const [data, setData] = useState<ActivityLogsResponse | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [summary, setSummary] = useState<ActivityLogsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{page: number; limit: number; total: number; pages: number} | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: ActivityLogsSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.module !== undefined) cleanParams.module = params.module;
    if (params.action !== undefined) cleanParams.action = params.action;
    if (params.severity !== undefined) cleanParams.severity = params.severity;
    if (params.user_id !== undefined) cleanParams.user_id = params.user_id;
    if (params.entity_type !== undefined) cleanParams.entity_type = params.entity_type;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.module,
    params?.action,
    params?.severity,
    params?.user_id,
    params?.entity_type,
    params?.start_date,
    params?.end_date,
    params?.search
  ]);

  const fetchActivityLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await activityLogsApi.getActivityLogs(stableParams);
      
      if (response.data?.data) {
        setData(response.data.data);
        setLogs(response.data.data.logs || []);
        setSummary(response.data.data.summary || null);
        setPagination(response.data.pagination ? {
          page: response.data.pagination.current_page,
          limit: response.data.pagination.items_per_page,
          total: response.data.pagination.total_items,
          pages: response.data.pagination.total_pages
        } : null);
      } else {
        setError('No activity logs data received');
        setLogs([]);
        setSummary(null);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch activity logs');
      setLogs([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchActivityLogs();
  }, [fetchActivityLogs]);

  return {
    data,
    logs,
    summary,
    loading,
    error,
    pagination,
    refetch: fetchActivityLogs
  };
};

// Hook for getting activity logs by module
export const useActivityLogsByModule = (
  module: 'product' | 'repair' | 'notification',
  params?: Omit<ActivityLogsSearchParams, 'module'>
) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{page: number; limit: number; total: number; pages: number} | null>(null);

  const fetchModuleLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await activityLogsApi.getActivityLogsByModule(module, params);
      
      if (response.data?.data) {
        setLogs(response.data.data);
        setPagination(response.data.pagination ? {
          page: response.data.pagination.current_page,
          limit: response.data.pagination.items_per_page,
          total: response.data.pagination.total_items,
          pages: response.data.pagination.total_pages
        } : null);
      } else {
        setError('No module logs data received');
        setLogs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch module logs');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [module, params]);

  const paramsString = JSON.stringify(params);

  useEffect(() => {
    fetchModuleLogs();
  }, [fetchModuleLogs, module, paramsString]);

  return {
    logs,
    loading,
    error,
    pagination,
    refetch: fetchModuleLogs
  };
};

// Hook for getting activity logs by entity
export const useActivityLogsByEntity = (
  entityType: 'Product' | 'Repair' | 'User' | 'Customer' | 'Vendor',
  entityId: string,
  params?: { page?: number; limit?: number }
) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{page: number; limit: number; total: number; pages: number} | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: { page?: number; limit?: number } = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.page, params?.limit]);

  const fetchEntityLogs = useCallback(async () => {
    if (!entityId) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await activityLogsApi.getActivityLogsByEntity(entityType, entityId, stableParams);
      
      if (response.data?.data) {
        setLogs(response.data.data);
        setPagination(response.data.pagination ? {
          page: response.data.pagination.current_page,
          limit: response.data.pagination.items_per_page,
          total: response.data.pagination.total_items,
          pages: response.data.pagination.total_pages
        } : null);
      } else {
        setError('No entity logs data received');
        setLogs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch entity logs');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, stableParams]);

  useEffect(() => {
    fetchEntityLogs();
  }, [fetchEntityLogs]);

  return {
    logs,
    loading,
    error,
    pagination,
    refetch: fetchEntityLogs
  };
};

// Hook for activity logs statistics/summary
export const useActivityLogsStats = () => {
  const [stats, setStats] = useState<ActivityLogsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      // Get basic stats from the main activity logs endpoint
      const response = await activityLogsApi.getActivityLogs({ limit: 1 });
      
      if (response.data?.data?.summary) {
        setStats(response.data.data.summary);
      } else {
        setError('No stats data received');
        setStats(null);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch activity logs stats');
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats
  };
};

// Utility function to format activity log for display
export const formatActivityLogForAudit = (log: ActivityLog) => {
  return {
    id: log.id,
    staff: `${log.user?.firstName} ${log.user?.lastName}`,
    role: log.user?.staffId, // Could be enhanced with actual role data
    actionType: log.action,
    description: log.description,
    branch: log.metadata?.branch || 'N/A',
    timestamp: new Date(log.timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }),
    severity: log.severity,
    module: log.module,
    entityType: log.entityType,
    entityId: log.entityId
  };
};

// Hook for real-time activity logs (with polling)
export const useRealTimeActivityLogs = (
  params?: ActivityLogsSearchParams,
  pollingInterval: number = 30000 // 30 seconds
) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: ActivityLogsSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.module !== undefined) cleanParams.module = params.module;
    if (params.action !== undefined) cleanParams.action = params.action;
    if (params.severity !== undefined) cleanParams.severity = params.severity;
    if (params.user_id !== undefined) cleanParams.user_id = params.user_id;
    if (params.entity_type !== undefined) cleanParams.entity_type = params.entity_type;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.module,
    params?.action,
    params?.severity,
    params?.user_id,
    params?.entity_type,
    params?.start_date,
    params?.end_date,
    params?.search
  ]);

  const fetchLogs = useCallback(async () => {
    try {
      setError(null);
      const response = await activityLogsApi.getActivityLogs(stableParams);
      
      if (response.data?.data?.logs) {
        setLogs(response.data.data.logs);
        setLastUpdated(new Date());
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch activity logs');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    // Initial fetch
    fetchLogs();

    // Set up polling
    const interval = setInterval(fetchLogs, pollingInterval);

    return () => clearInterval(interval);
  }, [fetchLogs, pollingInterval]);

  return {
    logs,
    loading,
    error,
    lastUpdated,
    refetch: fetchLogs
  };
};
