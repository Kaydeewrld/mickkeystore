import { api } from './apiService';

// Type definitions for product sales
export interface Address {
  country: string;
  state: string;
  city: string;
  street: string;
}

export interface BuyerItemView  {
  product_id: {
    _id: string;
    itemName: string;
    quantity: number;
    productImages: string[];
    category: {
      _id: string;
      name: string;
      description: string;
      createdAt: string;
      updatedAt: string;
      __v: number;
    };
    imeiSku: string[];
    costPrice: number;
    purchaseDescription: string;
    tax: number;
    profit: string;
    sellingPrice: number;
    sellingDescription: string;
    sellingTax: number;
    vendor: string;
    purchaseSource: string;
    productUnits: {
      imei: string;
      status: string;
      branch: string;
      saleId: string;
      returnId: string;
      soldAt: string;
      returnedAt: string;
      notes: string;
    }[];
    stockLocation: {
      branch: string;
      openingQuantity: number;
      closingQuantity: number;
      _id: string;
    }[];
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
  };
  quantity: number;
  imeis: string[];
  _id: string;
}

export interface ProductItem {
  "product_id": string,
  "quantity": number,
  "itemName": string,
  "category": string,
  "costPrice": number,
  "purchaseDescription": string,
  "tax": number,
  "profit": string,
  "sellingPrice"?: number,
  "vendor"?: string,
  "imeis": string[],
  "productImages": string[],
}

export interface ProductItemView {
    "product_id": {
  "quantity": number,
  "itemName": string,
  "category": string,
  "costPrice": number,
  "purchaseDescription": string,
  "tax": number,
  "profit": string,
  "sellingPrice"?: number,
  "vendor"?: string,
  "imeis": string[],
  "productImages": string[],
  productUnits: {
    imei: string,
    status: string
    branch: string,
    saleId?: string,
    returnId?: string,
    soldAt?: string,
    returnedAt?: string
  }
  }
}
export interface ProductItemCreate {
  product_id: string;
  quantity: number;
  imeis?: string[];
}

export interface ProductSalesView {
  _id?: string;
  customer_name: string;
  customer_id: string;
  customer_phone_number: string;
  customer_address: string;
  address?: Address;
  loyalty_id?: string;
  counter_balance?: number;
  branch: {
    balance: number;
    _id: string;
    name: string;
    address: string;
    state: string;
    country: string;
    zipCode: string;
    __v: number;
  };
  sales_type: 'sale' | 'swap';
  seller_item?: BuyerItemView[];
  buyer_item?: ProductItemView[];
  customer_note?: string;
  delivery_fee?: number;
  payment_mode: 'Bank Transfer' | 'POS' | 'cash';
  bank?: string;
  discount?: number;
  swap_id?: string;
  date_of_receipt?: string;
  "sales_person": {
    "_id": string;
    firstName: string;
    lastName: string;
    name: string;
    staffId: string;
    email: string;
    phoneNumber: string;
    dateOfBirth: string;
    maritalStatus: string;
    gender: string;
    nationality: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    department: string;
    role: string;
    jobTitle: string;
    "status": "Active",
    workMode: string;
    isVerified: boolean;
    resumptionDate: string;
    expectedWorkingDays: string[];
    branchId: string;
    needsPasswordChange: boolean;
    __v: number;
};
  reference?: string;
  email_receipt?: string[];
  points?: number;
  delivery_status?: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled';
  createdAt?: string;
  sales_receipt?: string; 
  updatedAt?: string;
  total: number;
  sub_total: number;
  status?: 'Unpaid' | 'Paid';
  nin?: string;
  nin_image_url?: string;
  customer?: {
    _id: string;
    name: string;
    email: string;
    phoneNumber: string;
    address: string;
    type: 'individual' | 'business';
    profile_image?: string;
    pointBalance: number;
    branchId: string;
    createdAt: string;
    updatedAt: string;
  };
}
export interface ProductSales {
  _id?: string;
  customer_name: string;
  customer_id: string;
  customer_phone_number: string;
  customer_address: string;
  address?: Address;
  loyalty_id?: string;
  counter_balance?: number;
  branch: {
    balance: number;
    _id: string;
    name: string;
    address: string;
    state: string;
    country: string;
    zipCode: string;
    __v: number;
  };
  sales_type: 'sale' | 'swap';
  seller_item?: BuyerItemView[];
  buyer_item?: ProductItem[];
  customer_note?: string;
  delivery_fee?: number;
  payment_mode: 'Bank Transfer' | 'POS' | 'cash';
  bank?: string;
  discount?: number;
  swap_id?: string;
  date_of_receipt?: string;
  "sales_person": {
    "_id": string;
    firstName: string;
    lastName: string;
    name: string;
    staffId: string;
    email: string;
    phoneNumber: string;
    dateOfBirth: string;
    maritalStatus: string;
    gender: string;
    nationality: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    department: string;
    role: string;
    jobTitle: string;
    "status": "Active",
    workMode: string;
    isVerified: boolean;
    resumptionDate: string;
    expectedWorkingDays: string[];
    branchId: string;
    needsPasswordChange: boolean;
    __v: number;
};
  reference?: string;
  email_receipt?: string[];
  points?: number;
  delivery_status?: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled';
  createdAt?: string;
  sales_receipt?: string; 
  updatedAt?: string;
  total: number;
  sub_total: number;
  status?: 'Unpaid' | 'Paid';
  nin?: string;
  nin_image_url?: string;
  customer?: {
    _id: string;
    name: string;
    email: string;
    phoneNumber: string;
    address: string;
    type: 'individual' | 'business';
    profile_image?: string;
    pointBalance: number;
    branchId: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface CreateProductSalesRequest {
  customer_name: string;
  customer_phone_number: string;
  customer_address: string;
  loyalty_id?: string;
  branch: string;
  sales_type: 'sale' | 'swap';
  seller_item?: ProductItemCreate[];
  buyer_item?: ProductItem[];
  customer_note?: string;
  delivery_fee?: number;
  payment_mode: 'Bank Transfer' | 'POS' | 'cash';
  bank?: string;
  reference?: string;
  email_receipt?: string[];
  points?: number;
  delivery_status?: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled';
  counter_balance?: number;
  discount?: number;
  discount_percentage?: number;
  nin?: string;
  nin_image_url?: string;
}

export interface UpdateProductSalesRequest {
  customer_name?: string;
  customer_phone_number?: string;
  customer_address?: string;
  address?: Address;
  loyalty_id?: string;
  branch?: string;
  sales_type?: 'sale' | 'swap';
  seller_item?: ProductItemCreate[];
  buyer_item?: ProductItemCreate[];
  customer_note?: string;
  delivery_fee?: number;
  payment_mode?: 'Bank Transfer' | 'POS' | 'cash';
  bank?: string;
  reference?: string;
  email_receipt?: string[];
  delivery_status?: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled';
  status?: 'paid' | 'unpaid'
}

export interface ProductSalesSearchParams {
  page?: number;
  limit?: number;
  search?: string;
  sales_type?: 'sale' | 'swap';
  payment_mode?: 'Bank Transfer' | 'POS' | 'cash';
  start_date?: string;
  end_date?: string;
  branch?: string;
}

export interface ProductSalesResponse {
  success: boolean;
  message: string;
  data: ProductSales;
}

export interface ProductSalesListResponse {
  success: boolean;
  message: string;
  data: ProductSales[];
  pagination: {
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
  };
}

export interface ProductSalesStats {
  totalQuantity: number;
  totalRevenue: number;
  averagePrice: number;
  totalSales: number;
}

export interface MonthlyTrend {
  _id: {
    year: number;
    month: number;
  };
  quantity: number;
  revenue: number;
  salesCount: number;
}

export interface ProductSalesHistoryResponse {
  success: boolean;
  message: string;
  data: {
    product: {
      _id: string;
      itemName: string;
      category: {
        _id: string;
        name: string;
        description: string;
      };
      costPrice: number;
      sellingPrice: number;
    };
    sales: ProductSales[];
    summary: ProductSalesStats;
    monthlyTrends: MonthlyTrend[];
    pagination: {
      current_page: number;
      total_pages: number;
      total_items: number;
      items_per_page: number;
    };
  };
}

// API service functions
export const productSalesApi = {
  // Create a new product sale or swap
  createProductSales: async (salesData: CreateProductSalesRequest) => {
    return api.post<ProductSalesResponse>('/product-sales', salesData);
  },

  // Get all product sales with pagination, search, and filtering
  getProductSales: async (params?: ProductSalesSearchParams) => {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.sales_type) queryParams.append('sales_type', params.sales_type);
    if (params?.payment_mode) queryParams.append('payment_mode', params.payment_mode);
    if (params?.start_date) queryParams.append('start_date', params.start_date);
    if (params?.end_date) queryParams.append('end_date', params.end_date);
    if (params?.branch) queryParams.append('branch', params.branch);

    const url = `/product-sales${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return api.get<ProductSalesListResponse>(url);
  },

  // Get product sales by ID
  getProductSalesById: async (id: string) => {
    return api.get<ProductSalesResponse>(`/product-sales/${id}`);
  },

  // Update product sales
  updateProductSales: async (id: string, updateData: UpdateProductSalesRequest) => {
    return api.put<ProductSalesResponse>(`/product-sales/${id}`, updateData);
  },
  updateProductSalesReceipt: async (id: string, updateData: UpdateProductSalesRequest) => {
    return api.patch<ProductSalesResponse>(`/product-sales/${id}/payment-status`, updateData);
  },

  // Delete product sales
  deleteProductSales: async (id: string) => {
    return api.delete<{ success: boolean; message: string }>(`/product-sales/${id}`);
  },

  // Get sales history for a specific product
  getProductSalesHistory: async (
    productId: string, 
    params?: {
      page?: number;
      limit?: number;
      start_date?: string;
      end_date?: string;
      branch?: string;
      sales_type?: 'sale' | 'swap';
      payment_mode?: 'Bank Transfer' | 'POS' | 'cash';
    }
  ) => {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.start_date) queryParams.append('start_date', params.start_date);
    if (params?.end_date) queryParams.append('end_date', params.end_date);
    if (params?.branch) queryParams.append('branch', params.branch);
    if (params?.sales_type) queryParams.append('sales_type', params.sales_type);
    if (params?.payment_mode) queryParams.append('payment_mode', params.payment_mode);

    const url = `/product-sales/product/${productId}/history${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return api.get<ProductSalesHistoryResponse>(url);
  },

  // Get swaps with pagination and filtering
  getSwaps: async (params?: {
    page?: number;
    limit?: number;
    branch?: string;
    status?: string;
    search?: string;
    payment_mode?: string;
    start_date?: string;
    end_date?: string;
  }) => {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.branch) queryParams.append('branch', params.branch);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.search) queryParams.append('search', params.search);
    if (params?.payment_mode) queryParams.append('payment_mode', params.payment_mode);
    if (params?.start_date) queryParams.append('start_date', params.start_date);
    if (params?.end_date) queryParams.append('end_date', params.end_date);

    const url = `/product-sales/swaps${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return api.get<{
      success: boolean;
      message: string;
      data: ProductSalesView[];
      pagination: {
        current_page: number;
        total_pages: number;
        total_items: number;
        items_per_page: number;
      };
    }>(url);
  }
};

export default productSalesApi;




