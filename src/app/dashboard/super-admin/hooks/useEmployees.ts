import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  employeesApi, 
  Employee, 
  CreateEmployeeRequest, 
  UpdateEmployeeRequest, 
  EmployeeSearchParams, 
  EmployeeStats,
  ChangePasswordRequest,
  PasswordResetRequest,
  VerifyOTPRequest,
  StaffAccountDetail,
  StaffAccountDetailsQuery,
  CreateStaffAccountWithSalaryRequest,
  UpdateStaffSalaryRequest
} from '../../../../api/employeesApi';

// Hook for fetching all employees with filtering and pagination
export const useEmployees = (params?: EmployeeSearchParams) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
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
    
    // Create a new object with only defined values to ensure consistent comparison
    const cleanParams: EmployeeSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.name !== undefined && params.name.trim()) cleanParams.name = params.name.trim();
    if (params.department !== undefined && params.department !== 'All staff') cleanParams.department = params.department;
    if (params.role !== undefined) cleanParams.role = params.role;
    if (params.status !== undefined) cleanParams.status = params.status;
    if (params.workMode !== undefined) cleanParams.workMode = params.workMode;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.sortBy !== undefined) cleanParams.sortBy = params.sortBy;
    if (params.sortOrder !== undefined) cleanParams.sortOrder = params.sortOrder;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.name,
    params?.department,
    params?.role,
    params?.status,
    params?.workMode,
    params?.branch,
    params?.sortBy,
    params?.sortOrder
  ]);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployees(stableParams);
      
      // Handle the actual API response format: {users: Employee[]}
      if (response.data.users) {
        setEmployees(response.data.users);
        // Set default pagination if not provided
        setPagination({
          current_page: 1,
          total_pages: 1,
          total_items: response.data.users.length,
          items_per_page: response.data.users.length
        });
      } else if (response.data.success && response.data.data) {
        // Fallback for expected format: {success: boolean, data: Employee[]}
        setEmployees(response.data.users || response.data.data || []);
        setPagination(response.data.pagination || null);
      } else {
        setError('Invalid response format from employees API');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employees');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  return { 
    employees, 
    loading, 
    error, 
    pagination, 
    refetch: fetchEmployees 
  };
};

// Hook for fetching a single employee by ID
export const useEmployee = (id: string) => {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployee = useCallback(async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployeeById(id);
      
      if (response.data.success && response.data.data) {
        setEmployee(response.data.data);
      } else if (response.data.user) {
        setEmployee(response.data.user);
      } else {
        setError(response.data.message || 'Failed to fetch employee');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employee');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEmployee();
  }, [fetchEmployee]);

  return { 
    employee, 
    loading, 
    error, 
    refetch: fetchEmployee 
  };
};

// Hook for employee CRUD operations
export const useEmployeeOperations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createEmployee = useCallback(async (employeeData: CreateEmployeeRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.createEmployee(employeeData);
      
      // Handle both response formats
      if (response.data.success && response.data.data) {
        return response.data.data;
      } else if (response.data.user) {
        // Handle the actual API response format: {message: string, user: Employee}
        return response.data.user;
      } else if (response.data.message) {
        // If there's a message but no success field, it might still be successful
        // Check if status is 201 or 200
        if (response.status === 201 || response.status === 200) {
          return response.data.user || response.data.data;
        } else {
          throw new Error(response.data.message);
        }
      } else {
        throw new Error('Invalid response format from create employee API');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to create employee';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateEmployee = useCallback(async (id: string, updateData: UpdateEmployeeRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.updateEmployee(id, updateData);
      
      // Handle both response formats
      if (response.data.success && response.data.data) {
        return response.data.data;
      } else if (response.data.user) {
        // Handle the actual API response format: {message: string, user: Employee}
        return response.data.user;
      } else if (response.data.message) {
        // If there's a message but no success field, it might still be successful
        // Check if status is 201 or 200
        if (response.status === 201 || response.status === 200) {
          return response.data.user || response.data.data;
        } else {
          throw new Error(response.data.message);
        }
      } else {
        throw new Error('Invalid response format from update employee API');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to update employee';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteEmployee = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.deleteEmployee(id);
      
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.message || 'Failed to delete employee');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to delete employee';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    createEmployee,
    updateEmployee,
    deleteEmployee,
    loading,
    error,
    clearError: () => setError(null)
  };
};

// Hook for employee statistics
export const useEmployeeStats = () => {
  const [stats, setStats] = useState<EmployeeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployeeStats();
      
      if (response.data.success) {
        setStats(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch employee statistics');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employee statistics');
    } finally {
      setLoading(false);
    }
  }, []);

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

// Hook for searching employees - DEPRECATED: Use useEmployees with search param instead
export const useEmployeeSearch = (searchTerm: string, params?: Omit<EmployeeSearchParams, 'search'>) => {
  console.warn('useEmployeeSearch is deprecated. Use useEmployees with search parameter instead.');
  
  // Use the main useEmployees hook with search parameter
  const searchParams: EmployeeSearchParams = {
    ...params,
    search: searchTerm.trim() || undefined
  };
  
  return useEmployees(searchParams);
};

// Hook for employees by department
export const useEmployeesByDepartment = (department: string, params?: Omit<EmployeeSearchParams, 'department'>) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeesByDepartment = useCallback(async () => {
    if (!department) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployeesByDepartment(department, params);
      
      // Handle the actual API response format: {users: Employee[]}
      if (response.data.users) {
        setEmployees(response.data.users);
      } else if (response.data.success && response.data.data) {
        setEmployees(response.data.users || response.data.data || []);
      } else {
        setError('Invalid response format from employees API');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employees by department');
    } finally {
      setLoading(false);
    }
  }, [department, params]);

  useEffect(() => {
    fetchEmployeesByDepartment();
  }, [fetchEmployeesByDepartment]);

  return { 
    employees, 
    loading, 
    error, 
    refetch: fetchEmployeesByDepartment 
  };
};

// Hook for employees by role
export const useEmployeesByRole = (role: string, params?: Omit<EmployeeSearchParams, 'role'>) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeesByRole = useCallback(async () => {
    if (!role) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployeesByRole(role, params);
      
      if (response.data.success) {
        setEmployees(response.data.users || response.data.data || []);
      } else {
        setError(response.data.message || 'Failed to fetch employees by role');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employees by role');
    } finally {
      setLoading(false);
    }
  }, [role, params]);

  useEffect(() => {
    fetchEmployeesByRole();
  }, [fetchEmployeesByRole]);

  return { 
    employees, 
    loading, 
    error, 
    refetch: fetchEmployeesByRole 
  };
};

// Hook for employees by status
export const useEmployeesByStatus = (status: string, params?: Omit<EmployeeSearchParams, 'status'>) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeesByStatus = useCallback(async () => {
    if (!status) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployeesByStatus(status, params);
      
      if (response.data.success) {
        setEmployees(response.data.users || response.data.data || []);
      } else {
        setError(response.data.message || 'Failed to fetch employees by status');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employees by status');
    } finally {
      setLoading(false);
    }
  }, [status, params]);

  useEffect(() => {
    fetchEmployeesByStatus();
  }, [fetchEmployeesByStatus]);

  return { 
    employees, 
    loading, 
    error, 
    refetch: fetchEmployeesByStatus 
  };
};

// Hook for employees by branch
export const useEmployeesByBranch = (branchId: string, params?: Omit<EmployeeSearchParams, 'branchId'>) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeesByBranch = useCallback(async () => {
    if (!branchId) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getEmployeesByBranch(branchId, params);
      
      if (response.data.success) {
        setEmployees(response.data.users || response.data.data || []);
      } else {
        setError(response.data.message || 'Failed to fetch employees by branch');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to fetch employees by branch');
    } finally {
      setLoading(false);
    }
  }, [branchId, params]);

  useEffect(() => {
    fetchEmployeesByBranch();
  }, [fetchEmployeesByBranch]);

  return { 
    employees, 
    loading, 
    error, 
    refetch: fetchEmployeesByBranch 
  };
};

// Hook for password management operations
export const usePasswordOperations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changePassword = useCallback(async (passwordData: ChangePasswordRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.changePassword(passwordData);
      
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.message || 'Failed to change password');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to change password';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const requestPasswordReset = useCallback(async (resetData: PasswordResetRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.requestPasswordReset(resetData);
      
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.message || 'Failed to request password reset');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to request password reset';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOTPAndSetPassword = useCallback(async (otpData: VerifyOTPRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.verifyOTPAndSetPassword(otpData);
      
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.message || 'Failed to verify OTP and set password');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to verify OTP and set password';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    changePassword,
    requestPasswordReset,
    verifyOTPAndSetPassword,
    loading,
    error,
    clearError: () => setError(null)
  };
};

// Hook for exporting employees data
export const useEmployeeExport = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportEmployees = useCallback(async (format: 'csv' | 'excel' = 'csv', params?: EmployeeSearchParams) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.exportEmployees(format, params);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `employees.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return true;
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string }).message || 'Failed to export employees';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    exportEmployees,
    loading,
    error,
    clearError: () => setError(null)
  };
};

// Hook for fetching staff account details
export const useStaffAccountDetails = (params?: StaffAccountDetailsQuery) => {
  const [accountDetails, setAccountDetails] = useState<StaffAccountDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null>(null);

  // Create a stable reference for params
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: StaffAccountDetailsQuery = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.account_number !== undefined && params.account_number.trim()) {
      cleanParams.account_number = params.account_number.trim();
    }
    if (params.account_name !== undefined && params.account_name.trim()) {
      cleanParams.account_name = params.account_name.trim();
    }
    
    return cleanParams;
  }, [params?.page, params?.limit, params?.account_number, params?.account_name]);

  const fetchAccountDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.getStaffAccountDetails(stableParams);
      
      if (response.data.accountDetails) {
        setAccountDetails(response.data.accountDetails);
        setPagination(response.data.pagination || null);
      } else {
        setError('Invalid response format from staff account details API');
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || 
                          (err as { response?: { data?: { message?: string } }; message?: string }).message || 
                          'Failed to fetch staff account details';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchAccountDetails();
  }, [fetchAccountDetails]);

  return { 
    accountDetails, 
    loading, 
    error, 
    pagination,
    refetch: fetchAccountDetails 
  };
};

// Hook for creating staff account with salary
export const useCreateStaffAccountWithSalary = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createAccountWithSalary = useCallback(async (data: CreateStaffAccountWithSalaryRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.createStaffAccountWithSalary(data);
      return response.data;
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || 
                          (err as { response?: { data?: { message?: string } }; message?: string }).message || 
                          'Failed to create staff account with salary';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    createAccountWithSalary,
    loading,
    error,
    clearError: () => setError(null)
  };
};

// Hook for updating staff salary
export const useUpdateStaffSalary = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateSalary = useCallback(async (userId: string, data: UpdateStaffSalaryRequest) => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesApi.updateStaffSalary(userId, data);
      return response.data;
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || 
                          (err as { response?: { data?: { message?: string } }; message?: string }).message || 
                          'Failed to update staff salary';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    updateSalary,
    loading,
    error,
    clearError: () => setError(null)
  };
};
