import { api } from "./apiService";

export type LoyaltyProgramType = "cashback" | "tier" | "points";

export interface CashbackSettings {
	percentage: number;
	minimumPurchaseAmount: number;
	walletExpiryDays: number;
}

export interface PointsSettings {
	nairaPerPoint: number;
	pointExpiryDays: number;
}

export interface LoyaltyProgramSettings {
	_id: string;
	isEnabled: boolean;
	activeProgramType: LoyaltyProgramType | null;
	cashback: CashbackSettings;
	points: PointsSettings;
	branchId?: string | null;
	updatedBy?: string;
	createdAt: string;
	updatedAt: string;
}

export interface LoyaltyTier {
	_id: string;
	name: string;
	minimumLifetimeSpend: number;
	cashbackPercentage: number;
	voucherAmount: number;
	priorityService: boolean;
	benefitsNotes?: string;
	sortOrder: number;
	isActive: boolean;
	branchId?: string | null;
}

export interface LoyaltyRedemptionLevel {
	_id: string;
	name: string;
	pointsRequired: number;
	rewardValue: number;
	description?: string;
	isActive: boolean;
	sortOrder: number;
}

export interface LoyaltyTransaction {
	_id: string;
	customer: { _id: string; name: string; phoneNumber?: string };
	branch: { _id: string; name: string };
	programType: LoyaltyProgramType;
	type: string;
	amount?: number;
	points?: number;
	walletBalanceAfter?: number;
	pointsBalanceAfter?: number;
	tierName?: string;
	description: string;
	createdAt: string;
}

export interface CustomerLoyaltySummary {
	settings: {
		isEnabled: boolean;
		activeProgramType: LoyaltyProgramType | null;
		cashback: CashbackSettings;
		points: PointsSettings;
	};
	customer: {
		id: string;
		name: string;
		walletBalance: number;
		pointBalance: number;
		lifetimeSpend: number;
	};
	tier: {
		id: string;
		name: string;
		cashbackPercentage: number;
		priorityService: boolean;
		benefitsNotes?: string;
	} | null;
	nextTier: {
		name: string;
		minimumLifetimeSpend: number;
		amountToReach: number;
	} | null;
	redemptionLevels: LoyaltyRedemptionLevel[];
	recentTransactions: LoyaltyTransaction[];
}

export interface LoyaltyReportData {
	summary: {
		totalTransactions: number;
		totalCashbackEarned: number;
		totalWalletRedeemed: number;
		totalPointsEarned: number;
		totalPointsRedeemed: number;
		tierUpgrades: number;
	};
	byProgram: Array<{ _id: string; count: number }>;
	byType: Array<{ _id: string; count: number }>;
	topCustomers: Array<{
		customerId: string;
		customerName: string;
		transactionCount: number;
		totalEarned: number;
	}>;
}

export interface LoyaltyConfigAuditLog {
	_id: string;
	userId: { firstName?: string; lastName?: string; email?: string };
	action: string;
	entityType: string;
	description: string;
	oldData?: Record<string, unknown>;
	newData?: Record<string, unknown>;
	createdAt: string;
}

export const loyaltyProgramApi = {
	getSettings: () =>
		api.get<{ success: boolean; settings: LoyaltyProgramSettings }>(
			"/loyalty/settings",
		),

	updateSettings: (data: Partial<LoyaltyProgramSettings>) =>
		api.put<{ success: boolean; settings: LoyaltyProgramSettings }>(
			"/loyalty/settings",
			data,
		),

	getTiers: (params?: { branch?: string; isActive?: boolean }) =>
		api.get<{ success: boolean; tiers: LoyaltyTier[] }>("/loyalty/tiers", {
			params,
		}),

	createTier: (data: Omit<LoyaltyTier, "_id" | "createdAt" | "updatedAt">) =>
		api.post<{ success: boolean; tier: LoyaltyTier }>("/loyalty/tiers", data),

	updateTier: (id: string, data: Partial<LoyaltyTier>) =>
		api.put<{ success: boolean; tier: LoyaltyTier }>(
			`/loyalty/tiers/${id}`,
			data,
		),

	deleteTier: (id: string) =>
		api.delete<{ success: boolean; message: string }>(
			`/loyalty/tiers/${id}`,
		),

	getRedemptionLevels: () =>
		api.get<{ success: boolean; redemptionLevels: LoyaltyRedemptionLevel[] }>(
			"/loyalty/redemption-levels",
		),

	createRedemptionLevel: (
		data: Omit<LoyaltyRedemptionLevel, "_id" | "createdAt" | "updatedAt">,
	) =>
		api.post<{ success: boolean; redemptionLevel: LoyaltyRedemptionLevel }>(
			"/loyalty/redemption-levels",
			data,
		),

	updateRedemptionLevel: (
		id: string,
		data: Partial<LoyaltyRedemptionLevel>,
	) =>
		api.put<{ success: boolean; redemptionLevel: LoyaltyRedemptionLevel }>(
			`/loyalty/redemption-levels/${id}`,
			data,
		),

	deleteRedemptionLevel: (id: string) =>
		api.delete<{ success: boolean; message: string }>(
			`/loyalty/redemption-levels/${id}`,
		),

	getTransactions: (params?: {
		customer?: string;
		branch?: string;
		programType?: string;
		type?: string;
		page?: number;
		limit?: number;
	}) =>
		api.get<{
			success: boolean;
			transactions: LoyaltyTransaction[];
			pagination: { page: number; limit: number; total: number; pages: number };
		}>("/loyalty/transactions", { params }),

	getCustomerSummary: (customerId: string) =>
		api.get<{ success: boolean; data: CustomerLoyaltySummary }>(
			`/loyalty/customers/${customerId}/summary`,
		),

	runBackfill: (customerId?: string) =>
		customerId
			? api.post<{ success: boolean; result: unknown }>(
					`/loyalty/backfill/${customerId}`,
				)
			: api.post<{ success: boolean; result: unknown }>("/loyalty/backfill"),

	getReports: (params?: {
		branch?: string;
		start_date?: string;
		end_date?: string;
	}) =>
		api.get<{ success: boolean; data: LoyaltyReportData }>(
			"/loyalty/reports",
			{ params },
		),

	getAuditLogs: (params?: { page?: number; limit?: number }) =>
		api.get<{
			success: boolean;
			auditLogs: LoyaltyConfigAuditLog[];
			pagination: { page: number; limit: number; total: number; pages: number };
		}>("/loyalty/audit-logs", { params }),
};
