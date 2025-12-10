import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { 
  superAdminProductsApi, 
  Product, 
  Category, 
  ProductSearchParams,
  AdvancedSearchParams,
  ProductSale,
  ProductSalesHistoryResponse,
  ProductSalesSearchParams,
  ProductSalesHistoryParams,
  ProductLog,
  ProductLogsSearchParams,
  ProductLogsByProductResponse,
  CreateProduct
} from '../../../../api/superAdminProductsApi';

// Hook for getting all products
export const useProducts = (params?: ProductSearchParams) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    totalCount: 0,
    currentPage: 1,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false
  });

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: ProductSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.category !== undefined) cleanParams.category = params.category;
    if (params.vendor !== undefined) cleanParams.vendor = params.vendor;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.minPrice !== undefined) cleanParams.minPrice = params.minPrice;
    if (params.maxPrice !== undefined) cleanParams.maxPrice = params.maxPrice;
    if (params.inStock !== undefined) cleanParams.inStock = params.inStock;
    if (params.sortBy !== undefined) cleanParams.sortBy = params.sortBy;
    if (params.sortOrder !== undefined) cleanParams.sortOrder = params.sortOrder;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.category,
    params?.vendor,
    params?.branch,
    params?.minPrice,
    params?.maxPrice,
    params?.inStock,
    params?.sortBy,
    params?.sortOrder
  ]);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProducts(stableParams);
      setProducts(response.data.products);
      setPagination({
        totalCount: response.data.totalCount,
        currentPage: response.data.currentPage,
        totalPages: response.data.totalPages,
        hasNextPage: response.data.hasNextPage,
        hasPrevPage: response.data.hasPrevPage
      });
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    loading,
    error,
    pagination,
    refetch: fetchProducts
  };
};

// Hook for searching products
export const useProductSearch = (params: AdvancedSearchParams) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchInfo, setSearchInfo] = useState<unknown>(null);

  const searchProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.searchProducts(params);
      setProducts(response.data.products);
      setSearchInfo(response.data.searchInfo);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to search products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  return {
    products,
    loading,
    error,
    searchInfo,
    searchProducts
  };
};

// Hook for getting categories
export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getCategories();
      setCategories(response.data.categories);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch categories');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return {
    categories,
    loading,
    error,
    refetch: fetchCategories
  };
};

// Hook for getting a single product
export const useProduct = (id: string) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProduct = useCallback(async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductById(id);
      setProduct(response.data.product);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch product');
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  return {
    product,
    loading,
    error,
    refetch: fetchProduct
  };
};

// Hook for getting products by branch
export const useProductsByBranch = (branchId: string) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalProducts, setTotalProducts] = useState(0);

  const fetchProductsByBranch = useCallback(async () => {
    if (!branchId) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductsByBranch(branchId);
      setProducts(response.data.products);
      setTotalProducts(response.data.totalProducts);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch products by branch');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    fetchProductsByBranch();
  }, [fetchProductsByBranch]);

  return {
    products,
    loading,
    error,
    totalProducts,
    refetch: fetchProductsByBranch
  };
};

// Hook for product statistics - converted to React Query for better caching
export const useProductStats = (branch?: string) => {
  // Create a stable reference for branch to prevent infinite loops
  const stableBranch = useMemo(() => {
    return branch || undefined;
  }, [branch]);

  const { data, isLoading, error: queryError, refetch } = useQuery({
    queryKey: ['product-stats', stableBranch] as const,
    queryFn: async () => {
      const response = await superAdminProductsApi.getProductStats(stableBranch );
      return response.data;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes - cache to prevent unnecessary refetches
    retry: 2, // Retry failed requests twice
    retryDelay: 1000, // Wait 1 second between retries
  });

  return {
    stats: data || {
      totalProducts: 0,
      totalValue: 0,
      lowStockProducts: 0,
      outOfStockProducts: 0,
      categoriesCount: 0
    },
    loading: isLoading,
    error: queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null,
    refetch: async () => { await refetch(); }
  };
};

// Hook for product operations (create, update, delete)
export const useProductOperations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createProduct = async (productData: Partial<CreateProduct>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.createProduct(productData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to create product');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateProduct = async (id: string, productData: Partial<CreateProduct>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.updateProduct(id, productData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to update product');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.deleteProduct(id);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to delete product');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const bulkUpdateProducts = async (productIds: string[], updateData: Partial<Product>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.bulkUpdateProducts(productIds, updateData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to bulk update products');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    createProduct,
    updateProduct,
    deleteProduct,
    bulkUpdateProducts
  };
};

// Hook for getting product sales
export const useProductSales = (params?: ProductSalesSearchParams) => {
  const [sales, setSales] = useState<ProductSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 0,
    total_items: 0,
    items_per_page: 20
  });

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: ProductSalesSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.sales_type !== undefined) cleanParams.sales_type = params.sales_type;
    if (params.payment_mode !== undefined) cleanParams.payment_mode = params.payment_mode;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.sales_type,
    params?.payment_mode,
    params?.start_date,
    params?.end_date
  ]);

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductSales(stableParams);
      setSales(response.data.data);
      setPagination(response.data.pagination);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch sales');
      setSales([]);
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  return {
    sales,
    loading,
    error,
    pagination,
    refetch: fetchSales
  };
};

// Hook for getting a single product sale
export const useProductSale = (id: string) => {
  const [sale, setSale] = useState<ProductSale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSale = useCallback(async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductSaleById(id);
      setSale(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch sale');
      setSale(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchSale();
  }, [fetchSale]);

  return {
    sale,
    loading,
    error,
    refetch: fetchSale
  };
};

// Hook for getting product sales history
export const useProductSalesHistory = (productId: string, params?: ProductSalesHistoryParams) => {
  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: ProductSalesHistoryParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.sales_type !== undefined) cleanParams.sales_type = params.sales_type;
    if (params.payment_mode !== undefined) cleanParams.payment_mode = params.payment_mode;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.start_date,
    params?.end_date,
    params?.branch,
    params?.sales_type,
    params?.payment_mode
  ]);

  const {
    data: history,
    isLoading: loading,
    error: queryError,
    refetch
  } = useQuery({
    queryKey: ['product-sales-history', productId, stableParams] as const,
    queryFn: async () => {
      if (!productId) return null;
      const response = await superAdminProductsApi.getProductSalesHistory(productId, stableParams);
      return response.data.data;
    },
    enabled: !!productId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 2,
  } as UseQueryOptions<ProductSalesHistoryResponse['data'] | null, Error>);

  // Convert error to string format for backward compatibility
  const error = useMemo(() => {
    if (!queryError) return null;
    
    if (queryError instanceof Error) {
      return queryError.message;
    }
    
    // Handle Axios errors
    const axiosError = queryError as {
      response?: { data?: { message?: string } };
    };
    return (
      axiosError.response?.data?.message || 'Failed to fetch sales history'
    );
  }, [queryError]);

  return {
    history: history ?? null,
    loading,
    error,
    refetch
  };
};

// Hook for sales statistics
export const useSalesStats = (params?: {
  start_date?: string;
  end_date?: string;
  branch?: string;
  sales_type?: 'sale' | 'swap';
}) => {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalRevenue: 0,
    averageOrderValue: 0,
    totalCustomers: 0,
    salesByType: {
      sale: 0,
      swap: 0
    },
    salesByPaymentMode: {
      cash: 0,
      'Bank Transfer': 0,
      POS: 0
    },
    topSellingProducts: [] as Array<{
      product_id: string;
      product_name: string;
      quantity_sold: number;
      revenue: number;
    }>,
    monthlyTrends: [] as Array<{
      month: string;
      sales: number;
      revenue: number;
    }>
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getSalesStats(params);
      setStats(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch sales statistics');
    } finally {
      setLoading(false);
    }
  }, [params]);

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

// Hook for sales operations (create, update, delete)
export const useSalesOperations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSale = async (saleData: Partial<ProductSale>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.createProductSale(saleData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to create sale');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateSale = async (id: string, saleData: Partial<ProductSale>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.updateProductSale(id, saleData);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to update sale');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteSale = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.deleteProductSale(id);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to delete sale');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const exportSales = async (params?: ProductSalesSearchParams) => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.exportSales(params);
      return response.data;
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to export sales');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    createSale,
    updateSale,
    deleteSale,
    exportSales
  };
};

// Hook for getting product logs
export const useProductLogs = (params?: ProductLogsSearchParams) => {
  const [logs, setLogs] = useState<ProductLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 0,
    total_items: 0,
    items_per_page: 10
  });

  // Create a stable reference for params to prevent infinite loops
  const stableParams = useMemo(() => {
    if (!params) return undefined;
    
    const cleanParams: ProductLogsSearchParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.product_id !== undefined) cleanParams.product_id = params.product_id;
    if (params.activity_type !== undefined) cleanParams.activity_type = params.activity_type;
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.product_id,
    params?.activity_type,
    params?.branch,
    params?.start_date,
    params?.end_date
  ]);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductLogs(stableParams);
      setLogs(response.data.data);
      setPagination(response.data.pagination);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch product logs');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return {
    logs,
    loading,
    error,
    pagination,
    refetch: fetchLogs
  };
};

// Hook for getting a single product log
export const useProductLog = (id: string) => {
  const [log, setLog] = useState<ProductLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLog = useCallback(async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductLogById(id);
      setLog(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch product log');
      setLog(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLog();
  }, [fetchLog]);

  return {
    log,
    loading,
    error,
    refetch: fetchLog
  };
};

// Hook for getting product logs by product
export const useProductLogsByProduct = (productId: string, params?: {
  page?: number;
  limit?: number;
  activity_type?: 'sale' | 'restock' | 'transfer' | 'adjustment' | 'damage' | 'return';
  start_date?: string;
  end_date?: string;
  branch?: string;
}) => {
  const [data, setData] = useState<ProductLogsByProductResponse['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!productId) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await superAdminProductsApi.getProductLogsByProduct(productId, params);
      setData(response.data.data);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch product logs');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [productId, params]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: fetchData
  };
};
