import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  repairsApi, 
  Repair, 
  CreateRepairRequest, 
  UpdateRepairRequest, 
  UpdateRepairStatusRequest,
  RepairSearchParams,
  ActivityLog
} from '../../../../api/repairsApi';

// Hook for fetching repairs with search and filtering
export const useRepairs = (params?: RepairSearchParams) => {
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_items: 0,
    items_per_page: 10
  });

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: RepairSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.status !== undefined) cleanParams.status = params.status;
    if (params.assignedEngineer !== undefined) cleanParams.assignedEngineer = params.assignedEngineer;
    if (params.priorityLevel !== undefined) cleanParams.priorityLevel = params.priorityLevel;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.status,
    params?.assignedEngineer,
    params?.priorityLevel,
    params?.start_date,
    params?.end_date
  ]);

  const fetchRepairs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairs(stableParams);
      if (response.data.repairs) {
        setRepairs(response.data.repairs);
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }
      } else {
        setError('No repairs found');
        setRepairs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch repairs');
      setRepairs([]);
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchRepairs();
  }, [fetchRepairs]);

  return {
    repairs,
    loading,
    error,
    pagination,
    refetch: fetchRepairs
  };
};

// Hook for repair operations (create, update, delete, status)
export const useRepairOperations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createRepair = async (repairData: CreateRepairRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.createRepair(repairData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to create repair');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateRepair = async (id: string, updateData: UpdateRepairRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.updateRepair(id, updateData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to update repair');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateRepairStatus = async (id: string, status: UpdateRepairStatusRequest['status']) => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.updateRepairStatus(id, { status });
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to update repair status');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const markAsInProgress = async (id: string) => {
    return updateRepairStatus(id, 'In progress');
  };

  const markAsRepaired = async (id: string) => {
    return updateRepairStatus(id, 'Repaired');
  };

  const markAsCompleted = async (id: string) => {
    return updateRepairStatus(id, 'Completed');
  };

  const markAsReadyForPickup = async (id: string) => {
    return updateRepairStatus(id, 'Completed and ready for pick up');
  };

  return {
    loading,
    error,
    createRepair,
    updateRepair,
    updateRepairStatus,
    markAsInProgress,
    markAsRepaired,
    markAsCompleted,
    markAsReadyForPickup
  };
};

// Hook for getting a single repair
export const useRepair = (id: string) => {
  const [repair, setRepair] = useState<Repair | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRepair = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairById(id);
      if (response.data.repair) {
        setRepair(response.data.repair);
      } else {
        setError('Repair not found');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch repair');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchRepair();
    }
  }, [id, fetchRepair]);

  return {
    repair,
    loading,
    error,
    refetch: fetchRepair
  };
};

// Hook for getting repair by ticket ID
export const useRepairByTicketId = (ticketId: string) => {
  const [repair, setRepair] = useState<Repair | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRepairByTicketId = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairByTicketId(ticketId);
      if (response.data.repair) {
        setRepair(response.data.repair);
      } else {
        setError('Repair not found');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch repair');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    if (ticketId) {
      fetchRepairByTicketId();
    }
  }, [ticketId, fetchRepairByTicketId]);

  return {
    repair,
    loading,
    error,
    refetch: fetchRepairByTicketId
  };
};

// Hook for getting engineer repairs
export const useEngineerRepairs = (params?: { status?: string }) => {
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEngineerRepairs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getEngineerRepairs(params);
      if (response.data.repairs) {
        setRepairs(response.data.repairs);
      } else {
        setError('No repairs found');
        setRepairs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch engineer repairs');
      setRepairs([]);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchEngineerRepairs();
  }, [fetchEngineerRepairs]);

  return {
    repairs,
    loading,
    error,
    refetch: fetchEngineerRepairs
  };
};

// Hook for repair statistics
export const useRepairStats = (params?: {
  start_date?: string;
  end_date?: string;
  branch?: string;
  engineer?: string;
}) => {
  const [stats, setStats] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: typeof params = {};
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.engineer !== undefined) cleanParams.engineer = params.engineer;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.start_date,
    params?.end_date,
    params?.branch,
    params?.engineer
  ]);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairStats(stableParams);
      if (response.data.success) {
        setStats(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch repair stats');
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch repair stats');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats
  };
};

// Hook for repair activity logs
export const useRepairActivityLogs = (repairId: string) => {
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a stable reference for repairId to prevent infinite loops
  const stableRepairId = useMemo(() => {
    return repairId || '';
  }, [repairId]);

  const fetchActivityLogs = useCallback(async () => {
    if (!stableRepairId) {
      setActivityLogs([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairActivityLogs(stableRepairId);
      if (response.data.activityLogs) {
        setActivityLogs(response.data.activityLogs);
      } else {
        setError('No activity logs found');
        setActivityLogs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch activity logs');
      setActivityLogs([]);
    } finally {
      setLoading(false);
    }
  }, [stableRepairId]);

  useEffect(() => {
    fetchActivityLogs();
  }, [fetchActivityLogs]);

  return {
    activityLogs,
    loading,
    error,
    refetch: fetchActivityLogs
  };
};

// Hook for repairs by status
export const useRepairsByStatus = (status: string, params?: Omit<RepairSearchParams, 'status'>) => {
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRepairsByStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairs({ ...params, status: status as 'Pending' | 'In progress' | 'Repaired' | 'Repaired and sent back' | 'Completed' | 'Completed and ready for pick up' });
      if (response.data.repairs) {
        setRepairs(response.data.repairs);
      } else {
        setError('No repairs found');
        setRepairs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch repairs by status');
      setRepairs([]);
    } finally {
      setLoading(false);
    }
  }, [status, params]);

  useEffect(() => {
    fetchRepairsByStatus();
  }, [fetchRepairsByStatus]);

  return {
    repairs,
    loading,
    error,
    refetch: fetchRepairsByStatus
  };
};

// Hook for repairs by engineer
export const useRepairsByEngineer = (engineerId: string, params?: Omit<RepairSearchParams, 'assignedEngineer'>) => {
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRepairsByEngineer = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairs({ ...params, assignedEngineer: engineerId });
      if (response.data.repairs) {
        setRepairs(response.data.repairs);
      } else {
        setError('No repairs found');
        setRepairs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch repairs by engineer');
      setRepairs([]);
    } finally {
      setLoading(false);
    }
  }, [engineerId, params]);

  useEffect(() => {
    if (engineerId) {
      fetchRepairsByEngineer();
    }
  }, [engineerId, fetchRepairsByEngineer]);

  return {
    repairs,
    loading,
    error,
    refetch: fetchRepairsByEngineer
  };
};

// Hook for repair search with debouncing
export const useRepairSearch = (searchTerm: string, params?: Omit<RepairSearchParams, 'search'>) => {
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRepairs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await repairsApi.getRepairs({ ...params, search: searchTerm });
      if (response.data.repairs) {
        setRepairs(response.data.repairs);
      } else {
        setRepairs([]);
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to search repairs');
      setRepairs([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, params]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm.trim()) {
        fetchRepairs();
      } else {
        setRepairs([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, fetchRepairs]);

  return {
    repairs,
    loading,
    error,
    refetch: fetchRepairs
  };
};
