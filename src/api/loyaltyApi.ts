import { api } from './apiService';

// ===== LOYALTY DISCOUNT TYPES =====

export interface LoyaltyDiscount {
  _id: string;
  loyalty_id: string;
  percentage_deduction: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLoyaltyDiscountRequest {
  loyalty_id: string;
  percentage_deduction: number;
}

export interface UpdateLoyaltyDiscountRequest {
  loyalty_id?: string;
  percentage_deduction?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  loyaltyDiscount?: T;
  loyaltyDiscounts?: T[];
  error?: string;
}

export interface LoyaltyDiscountsResponse {
  loyaltyDiscounts: LoyaltyDiscount[];
}

export interface LoyaltyDiscountResponse {
  loyaltyDiscount: LoyaltyDiscount;
}

export interface CreateLoyaltyDiscountResponse {
  message: string;
  loyaltyDiscount: LoyaltyDiscount;
}

export interface UpdateLoyaltyDiscountResponse {
  message: string;
  loyaltyDiscount: LoyaltyDiscount;
}

export interface DeleteLoyaltyDiscountResponse {
  message: string;
}

// ===== LOYALTY DISCOUNTS API =====

// ===== LOYALTY RULE TYPES =====

export interface LoyaltyRule {
  _id: string;
  eligibilityAmount: number;
  rewardedAmount: number;
  branch: string | 'all';
  autoApply: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLoyaltyRuleRequest {
  eligibilityAmount: number;
  rewardedAmount: number;
  branch: string | 'all';
  autoApply: boolean;
  isActive: boolean;
}

export interface UpdateLoyaltyRuleRequest {
  eligibilityAmount?: number;
  rewardedAmount?: number;
  branch?: string | 'all';
  autoApply?: boolean;
  isActive?: boolean;
}

export interface GetLoyaltyRulesQuery {
  branch?: string;
  isActive?: boolean;
}

export interface CreateLoyaltyRuleResponse {
  success: boolean;
  message: string;
  count: number;
  loyaltyRules: LoyaltyRule[];
}

export interface GetLoyaltyRulesResponse {
  success: boolean;
  count: number;
  loyaltyRules: LoyaltyRule[];
}

export interface UpdateLoyaltyRuleResponse {
  success: boolean;
  message: string;
  loyaltyRule: LoyaltyRule;
}

export interface DeleteLoyaltyRuleResponse {
  success: boolean;
  message: string;
}

// ===== LOYALTY DISCOUNTS API =====

export const loyaltyApi = {
  /**
   * Create a new loyalty discount
   * Admin and Super Admin only
   */
  createLoyaltyDiscount: async (loyaltyData: CreateLoyaltyDiscountRequest) => {
    return api.post<CreateLoyaltyDiscountResponse>('/loyalty-discounts', loyaltyData);
  },

  /**
   * Get all loyalty discounts
   * Any authenticated user
   */
  getLoyaltyDiscounts: async () => {
    return api.get<LoyaltyDiscountsResponse>('/loyalty-discounts');
  },

  /**
   * Get loyalty discount by ID
   * Any authenticated user
   */
  getLoyaltyDiscountById: async (id: string) => {
    if (!id || id === 'undefined') {
      throw new Error('Loyalty discount ID is required');
    }
    return api.get<LoyaltyDiscountResponse>(`/loyalty-discounts/${id}`);
  },

  /**
   * Update loyalty discount by ID
   * Admin and Super Admin only
   */
  updateLoyaltyDiscount: async (id: string, updateData: UpdateLoyaltyDiscountRequest) => {
    if (!id || id === 'undefined') {
      throw new Error('Loyalty discount ID is required');
    }
    return api.put<UpdateLoyaltyDiscountResponse>(`/loyalty-discounts/${id}`, updateData);
  },

  /**
   * Delete loyalty discount by ID
   * Admin and Super Admin only
   */
  deleteLoyaltyDiscount: async (id: string) => {
    if (!id || id === 'undefined') {
      throw new Error('Loyalty discount ID is required');
    }
    return api.delete<DeleteLoyaltyDiscountResponse>(`/loyalty-discounts/${id}`);
  },

  // ===== LOYALTY RULES API =====

  /**
   * Create a new loyalty rule
   * Admin and Super Admin only
   * If branch is "all", creates one rule per branch
   */
  createLoyaltyRule: async (ruleData: CreateLoyaltyRuleRequest) => {
    return api.post<CreateLoyaltyRuleResponse>('/loyalty-discounts/rules', ruleData);
  },

  /**
   * Get all loyalty rules with optional filtering
   * Any authenticated user
   */
  getLoyaltyRules: async (query?: GetLoyaltyRulesQuery) => {
    // Build params object, excluding undefined values
    const params: Record<string, string | boolean> = {};
    if (query?.branch) {
      params.branch = query.branch;
    }
    if (query?.isActive !== undefined) {
      params.isActive = query.isActive;
    }
    return api.get<GetLoyaltyRulesResponse>('/loyalty-discounts/rules', { 
      params: Object.keys(params).length > 0 ? params : undefined 
    });
  },

  /**
   * Get loyalty rule by ID
   * Any authenticated user
   */
  getLoyaltyRuleById: async (id: string) => {
    if (!id || id === 'undefined') {
      throw new Error('Loyalty rule ID is required');
    }
    return api.get<UpdateLoyaltyRuleResponse>(`/loyalty-discounts/rules/${id}`);
  },

  /**
   * Update loyalty rule by ID
   * Admin and Super Admin only
   * All fields are optional - only provided fields will be updated
   */
  updateLoyaltyRule: async (id: string, updateData: UpdateLoyaltyRuleRequest) => {
    if (!id || id === 'undefined') {
      throw new Error('Loyalty rule ID is required');
    }
    return api.put<UpdateLoyaltyRuleResponse>(`/loyalty-discounts/rules/${id}`, updateData);
  },

  /**
   * Delete loyalty rule by ID
   * Admin and Super Admin only
   */
  deleteLoyaltyRule: async (id: string) => {
    if (!id || id === 'undefined') {
      throw new Error('Loyalty rule ID is required');
    }
    return api.delete<DeleteLoyaltyRuleResponse>(`/loyalty-discounts/rules/${id}`);
  }
};

export default loyaltyApi;
