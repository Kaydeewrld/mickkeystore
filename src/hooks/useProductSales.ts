import { useState, useEffect, useCallback, useMemo } from 'react';
import { productSalesApi, ProductSales, ProductSalesSearchParams, CreateProductSalesRequest, UpdateProductSalesRequest, EmailReceiptStatus } from '../api/productSalesApi';

export interface CreateSaleResult {
  sale: ProductSales;
  emailReceiptStatus?: EmailReceiptStatus;
}

export interface UseProductSalesParams extends ProductSalesSearchParams {
  autoFetch?: boolean;
}

export interface UseProductSalesReturn {
  sales: ProductSales[];
  loading: boolean;
  error: string | null;
  pagination: {
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  } | null;
  refetch: () => Promise<void>;
  clearError: () => void;
  createSale: (saleData: CreateProductSalesRequest, onError?: (error: string) => void) => Promise<CreateSaleResult | null>;
  updateSale: (id: string, updateData: UpdateProductSalesRequest) => Promise<ProductSales | null>;
  deleteSale: (id: string) => Promise<boolean>;
}

export const useProductSales = (params?: UseProductSalesParams): UseProductSalesReturn => {
  const [sales, setSales] = useState<ProductSales[]>([]);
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
    
    const cleanParams: UseProductSalesParams = {};
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search !== undefined && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.branch !== undefined) cleanParams.branch = params.branch;
    if (params.sales_type !== undefined) cleanParams.sales_type = params.sales_type;
    if (params.payment_mode !== undefined) cleanParams.payment_mode = params.payment_mode;
    if (params.start_date !== undefined) cleanParams.start_date = params.start_date;
    if (params.end_date !== undefined) cleanParams.end_date = params.end_date;
    if (params.autoFetch !== undefined) cleanParams.autoFetch = params.autoFetch;
    
    return cleanParams;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params?.page,
    params?.limit,
    params?.search,
    params?.branch,
    params?.sales_type,
    params?.payment_mode,
    params?.start_date,
    params?.end_date,
    params?.autoFetch
  ]);

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await productSalesApi.getProductSales(stableParams);
      
      if (response.data.success && response.data.data) {
        setSales(response.data.data);
        setPagination(response.data.pagination);
      } else {
        setError('Failed to fetch product sales');
      }
    } catch (err: unknown) {
      console.error('Error fetching product sales:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load product sales');
    } finally {
      setLoading(false);
    }
  }, [stableParams]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const createSale = useCallback(async (saleData: CreateProductSalesRequest, onError?: (error: string) => void): Promise<CreateSaleResult | null> => {
    try {
      setError(null);
      const response = await productSalesApi.createProductSales(saleData);
      
      if (response.data.success ) {
        setSales(prev => [response.data.data, ...prev]);
        return {
          sale: response.data.data,
          emailReceiptStatus: response.data.email_receipt_status,
        };
      } else {
        setError('Failed to create product sale');
        onError?.(response.data.message);
        return null;
      }
    } catch (err: unknown) {
      console.error('Error creating product sale:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to create product sale');
      onError?.((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to create product sale');
      return null;
    }
  }, []);

  const updateSale = useCallback(async (id: string, updateData: UpdateProductSalesRequest): Promise<ProductSales | null> => {
    try {
      setError(null);
      const response = await productSalesApi.updateProductSales(id, updateData);
      
      if (response.data.success && response.data.data) {
        // Update the sale in the list
        setSales(prev => prev.map(sale => 
          sale._id === id ? response.data.data : sale
        ));
        return response.data.data;
      } else {
        setError('Failed to update product sale');
        return null;
      }
    } catch (err: unknown) {
      console.error('Error updating product sale:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to update product sale');
      return null;
    }
  }, []);

  const deleteSale = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);
      const response = await productSalesApi.deleteProductSales(id);
      
      if (response.data.success) {
        // Remove the sale from the list
        setSales(prev => prev.filter(sale => sale._id !== id));
        return true;
      } else {
        setError('Failed to delete product sale');
        return false;
      }
    } catch (err: unknown) {
      console.error('Error deleting product sale:', err);
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to delete product sale');
      return false;
    }
  }, []);

  useEffect(() => {
    if (params?.autoFetch !== false) {
      fetchSales();
    }
  }, [fetchSales, params?.autoFetch]);

  return {
    sales,
    loading,
    error,
    pagination,
    refetch: fetchSales,
    clearError,
    createSale,
    updateSale,
    deleteSale,
  };
};
