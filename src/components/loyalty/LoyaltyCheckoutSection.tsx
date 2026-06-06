"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useLoyaltySettings } from "@/hooks/useLoyaltyProgram";
import type { CustomerLoyaltySummary } from "@/api/loyaltyProgramApi";

interface LoyaltyCheckoutSectionProps {
	customerId?: string;
	loyaltySummary?: CustomerLoyaltySummary | null;
	walletPayment: string;
	onWalletPaymentChange: (value: string) => void;
	redemptionLevelId: string;
	onRedemptionLevelChange: (value: string) => void;
}

export function LoyaltyCheckoutSection({
	loyaltySummary,
	walletPayment,
	onWalletPaymentChange,
	redemptionLevelId,
	onRedemptionLevelChange,
}: LoyaltyCheckoutSectionProps) {
	const { data: settings } = useLoyaltySettings();

	if (!settings?.isEnabled || !settings.activeProgramType) {
		return null;
	}

	const programType = settings.activeProgramType;
	const walletBalance = loyaltySummary?.customer.walletBalance ?? 0;
	const pointBalance = loyaltySummary?.customer.pointBalance ?? 0;
	const levels = loyaltySummary?.redemptionLevels ?? [];

	return (
		<div className="space-y-4 rounded-lg border p-4 bg-card">
			<h3 className="font-semibold text-sm">Loyalty Rewards</h3>

			{(programType === "cashback" || programType === "tier") &&
				walletBalance > 0 && (
					<div className="space-y-2">
						<Label>Wallet Balance: ₦{walletBalance.toLocaleString()}</Label>
						<Input
							type="number"
							min={0}
							max={walletBalance}
							placeholder="Amount to pay from wallet"
							value={walletPayment}
							onChange={(e) => onWalletPaymentChange(e.target.value)}
						/>
					</div>
				)}

			{programType === "points" && pointBalance > 0 && levels.length > 0 && (
				<div className="space-y-2">
					<Label>
						Points Balance: {pointBalance.toLocaleString()} — Redeem at checkout
					</Label>
					<Select
						value={redemptionLevelId}
						onValueChange={onRedemptionLevelChange}
					>
						<SelectTrigger>
							<SelectValue placeholder="Select redemption level" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="">None</SelectItem>
							{levels
								.filter((l) => l.pointsRequired <= pointBalance)
								.map((level) => (
									<SelectItem key={level._id} value={level._id}>
										{level.name} — {level.pointsRequired} pts = ₦
										{level.rewardValue.toLocaleString()} off
									</SelectItem>
								))}
						</SelectContent>
					</Select>
				</div>
			)}
		</div>
	);
}
