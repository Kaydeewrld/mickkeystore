import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
	loyaltyProgramApi,
	LoyaltyProgramSettings,
	LoyaltyTier,
	LoyaltyRedemptionLevel,
} from "@/api/loyaltyProgramApi";
import { toast } from "sonner";

export function useLoyaltySettings() {
	return useQuery({
		queryKey: ["loyalty-settings"],
		queryFn: async () => {
			const res = await loyaltyProgramApi.getSettings();
			return res.data.settings;
		},
	});
}

export function useLoyaltySettingsOperations() {
	const queryClient = useQueryClient();

	const updateSettings = useMutation({
		mutationFn: (data: Partial<LoyaltyProgramSettings>) =>
			loyaltyProgramApi.updateSettings(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["loyalty-settings"] });
			toast.success("Loyalty settings saved");
		},
		onError: () => toast.error("Failed to save loyalty settings"),
	});

	return { updateSettings };
}

export function useLoyaltyTiers(branch?: string) {
	return useQuery({
		queryKey: ["loyalty-tiers", branch],
		queryFn: async () => {
			const res = await loyaltyProgramApi.getTiers(
				branch ? { branch } : undefined,
			);
			return res.data.tiers;
		},
	});
}

export function useLoyaltyTierOperations() {
	const queryClient = useQueryClient();

	const createTier = useMutation({
		mutationFn: (data: Omit<LoyaltyTier, "_id">) =>
			loyaltyProgramApi.createTier(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["loyalty-tiers"] });
			toast.success("Tier created");
		},
		onError: () => toast.error("Failed to create tier"),
	});

	const updateTier = useMutation({
		mutationFn: ({ id, data }: { id: string; data: Partial<LoyaltyTier> }) =>
			loyaltyProgramApi.updateTier(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["loyalty-tiers"] });
			toast.success("Tier updated");
		},
		onError: () => toast.error("Failed to update tier"),
	});

	const deleteTier = useMutation({
		mutationFn: (id: string) => loyaltyProgramApi.deleteTier(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["loyalty-tiers"] });
			toast.success("Tier deleted");
		},
		onError: () => toast.error("Failed to delete tier"),
	});

	return { createTier, updateTier, deleteTier };
}

export function useRedemptionLevels() {
	return useQuery({
		queryKey: ["loyalty-redemption-levels"],
		queryFn: async () => {
			const res = await loyaltyProgramApi.getRedemptionLevels();
			return res.data.redemptionLevels;
		},
	});
}

export function useRedemptionLevelOperations() {
	const queryClient = useQueryClient();

	const createLevel = useMutation({
		mutationFn: (data: Omit<LoyaltyRedemptionLevel, "_id">) =>
			loyaltyProgramApi.createRedemptionLevel(data),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ["loyalty-redemption-levels"],
			});
			toast.success("Redemption level created");
		},
		onError: () => toast.error("Failed to create redemption level"),
	});

	const updateLevel = useMutation({
		mutationFn: ({
			id,
			data,
		}: {
			id: string;
			data: Partial<LoyaltyRedemptionLevel>;
		}) => loyaltyProgramApi.updateRedemptionLevel(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ["loyalty-redemption-levels"],
			});
			toast.success("Redemption level updated");
		},
		onError: () => toast.error("Failed to update redemption level"),
	});

	const deleteLevel = useMutation({
		mutationFn: (id: string) => loyaltyProgramApi.deleteRedemptionLevel(id),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ["loyalty-redemption-levels"],
			});
			toast.success("Redemption level deleted");
		},
		onError: () => toast.error("Failed to delete redemption level"),
	});

	return { createLevel, updateLevel, deleteLevel };
}

export function useCustomerLoyaltySummary(customerId?: string) {
	return useQuery({
		queryKey: ["customer-loyalty-summary", customerId],
		queryFn: async () => {
			if (!customerId) return null;
			const res = await loyaltyProgramApi.getCustomerSummary(customerId);
			return res.data.data;
		},
		enabled: !!customerId,
	});
}

export function useLoyaltyTransactions(params?: {
	customer?: string;
	branch?: string;
	page?: number;
}) {
	return useQuery({
		queryKey: ["loyalty-transactions", params],
		queryFn: async () => {
			const res = await loyaltyProgramApi.getTransactions(params);
			return res.data;
		},
	});
}

export function useLoyaltyReports(params?: {
	branch?: string;
	start_date?: string;
	end_date?: string;
}) {
	return useQuery({
		queryKey: ["loyalty-reports", params],
		queryFn: async () => {
			const res = await loyaltyProgramApi.getReports(params);
			return res.data.data;
		},
	});
}

export function useLoyaltyAuditLogs(page = 1) {
	return useQuery({
		queryKey: ["loyalty-audit-logs", page],
		queryFn: async () => {
			const res = await loyaltyProgramApi.getAuditLogs({ page, limit: 20 });
			return res.data;
		},
	});
}

export function useLoyaltyBackfill() {
	const backfill = useMutation({
		mutationFn: (customerId?: string) =>
			loyaltyProgramApi.runBackfill(customerId),
		onSuccess: () => toast.success("Loyalty backfill completed"),
		onError: () => toast.error("Backfill failed"),
	});
	return { backfill };
}
