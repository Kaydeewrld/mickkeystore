import { api } from "./apiService";
import { sanitizeCreateCustomerRequest } from "@/lib/customerValidation";

// ===== CUSTOMER TYPES =====

export interface Customer {
	_id: string;
	name: string;
	email: string;
	phoneNumber: string;
	address: string;
	type: "individual" | "business";
	profile_image?: string;
	createdAt: string;
	updatedAt: string;
	branchId: {
		_id: string;
		name: string;
		address: string;
		state: string;
		country: string;
		zipCode: string;
	};
	pointBalance: number;
	loyaltyDiscountsUsed: LoyaltyDiscount[];
	__v: number;
	financialSummary: {
		paidAmount: number;
		unpaidAmount: number;
		totalAmount: number;
	};
}

export interface CreateCustomerRequest {
	name: string;
	email?: string;
	phoneNumber: string;
	address: string;
	type: "individual" | "business";
	profile_image?: string;
	branch: string;
}

export interface UpdateCustomerRequest {
	name?: string;
	email?: string;
	phoneNumber?: string;
	address?: string;
	type?: "individual" | "business";
	profile_image?: string;
	branch?: string;
}

export interface LoyaltyDiscount {
	_id: string;
	loyalty_id: string;
	percentage_deduction: number;
	createdAt: string;
	updatedAt: string;
}

export interface DiscountUsed {
	discount: LoyaltyDiscount;
	usedAt: string;
}

export interface TierInfo {
	tier: string;
	min: number;
	next: number | null;
}

export interface PurchaseHistory {
	month: string;
	purchases: number;
}

export interface CustomerAnalytics {
	customer: Customer;
	totalPurchases: number;
	totalPurchaseValue: number;
	loyaltyTier: string;
	tierInfo: TierInfo;
	lineGraph: PurchaseHistory[];
	pointsToNextDiscount: number;
	nextDiscount: LoyaltyDiscount;
}

export interface CustomersResponse {
	customers: Customer[];
}

export interface CustomerResponse {
	customer: Customer;
}

export interface CreateCustomerResponse {
	message: string;
	customer: Customer;
}

export interface UpdateCustomerResponse {
	message: string;
	customer: Customer;
}

export interface DeleteCustomerResponse {
	message: string;
}

export interface DiscountsUsedResponse {
	discountsUsed: DiscountUsed[];
}

export interface ApiResponse<T> {
	success: boolean;
	message: string;
	data?: T;
	error?: string;
}

// ===== RECENT ACTIVITIES TYPES =====

export interface CustomerBasicInfo {
	_id: string;
	name: string;
	email: string;
	phoneNumber: string;
}

export interface ActivityBranch {
	_id: string;
	name: string;
	address: string;
	state: string;
	country: string;
	zipCode: string;
}

export interface ActivitySalesPerson {
	_id: string;
	name: string;
	firstName: string;
	lastName: string;
	email: string;
	staffId: string;
}

export interface ActivityProduct {
	_id: string;
	itemName: string;
	category: Record<string, string>;
}

export interface ActivitySellerItem {
	product_id: ActivityProduct;
	quantity: number;
	imeis: string[];
}

export interface Activity {
	_id: string;
	sales_receipt: string;
	sales_type: string;
	date_of_receipt: string;
	createdAt: string;
	updatedAt: string;
	status: string;
	payment_mode: string;
	bank: string;
	reference: string;
	customer_name: string;
	customer_phone_number: string;
	customer_address: string;
	address: {
		country: string;
		state: string;
		city: string;
		street: string;
	};
	customer_note: string;
	delivery_fee: number;
	counter_balance: number;
	discount: number;
	discount_percentage: number;
	sub_total: number;
	total: number;
	delivery_status: string;
	branch: ActivityBranch;
	sales_person: ActivitySalesPerson;
	loyalty_discount: Record<string, string>;
	seller_item: ActivitySellerItem[];
	buyer_item: Record<string, string>[];
	swap_id: string;
}

export interface ActivitiesSummary {
	totalSales: number;
	paidSales: number;
	unpaidSales: number;
	totalPaid: number;
	totalUnpaid: number;
	totalAmount: number;
}

export interface ActivitiesPagination {
	current_page: number;
	total_pages: number;
	total_items: number;
	items_per_page: number;
}

export interface CustomerRecentActivitiesResponse {
	customer: CustomerBasicInfo;
	activities: Activity[];
	summary: ActivitiesSummary;
	pagination: ActivitiesPagination;
}

// ===== CUSTOMERS API =====

export const customersApi = {
	// Create a new customer
	createCustomer: async (customerData: CreateCustomerRequest) => {
		return api.post<CreateCustomerResponse>(
			"/customers",
			sanitizeCreateCustomerRequest(customerData),
		);
	},

	// Get all customers
	getCustomers: async () => {
		return api.get<CustomersResponse>("/customers");
	},

	// Search customers by name, email, or phone number
	searchCustomers: async (query: string) => {
		const queryParams = new URLSearchParams();
		queryParams.append("query", query);

		const url = `/customers/search?${queryParams.toString()}`;
		return api.get<CustomersResponse>(url);
	},

	// Get customer by ID
	getCustomerById: async (id: string) => {
		return api.get<CustomerResponse>(`/customers/${id}`);
	},

	// Update customer
	updateCustomer: async (id: string, updateData: UpdateCustomerRequest) => {
		return api.put<UpdateCustomerResponse>(`/customers/${id}`, updateData);
	},

	// Delete customer
	deleteCustomer: async (id: string) => {
		return api.delete<DeleteCustomerResponse>(`/customers/${id}`);
	},

	// Get customer loyalty discounts used
	getCustomerLoyaltyDiscounts: async (id: string) => {
		return api.get<DiscountsUsedResponse>(
			`/customers/${id}/loyalty-discounts-used`,
		);
	},

	// Get customer analytics
	getCustomerAnalytics: async (
		id: string,
		params?: { period?: "week" | "month" }
	) => {
		const queryParams = new URLSearchParams();
		if (params?.period) {
			queryParams.append("period", params.period);
		}
		const query = queryParams.toString();
		return api.get<CustomerAnalytics>(
			`/customers/${id}/analytics${query ? `?${query}` : ""}`
		);
	},

	// Get customer recent activities
	getCustomerRecentActivities: async (
		id: string,
		page?: number,
		limit?: number,
	) => {
		const queryParams = new URLSearchParams();

		if (page !== undefined) {
			queryParams.append("page", page.toString());
		}

		if (limit !== undefined) {
			queryParams.append("limit", limit.toString());
		}

		const queryString = queryParams.toString();
		const url = `/customers/${id}/recent-activities${queryString ? `?${queryString}` : ""}`;

		return api.get<CustomerRecentActivitiesResponse>(url);
	},
};

export default customersApi;
