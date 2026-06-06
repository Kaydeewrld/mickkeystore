"use client";

import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";
import { useCustomerLoyaltySummary } from "@/hooks/useLoyaltyProgram";

interface LoyaltyProfileCardProps {
	customerId: string;
}

export function LoyaltyProfileCard({ customerId }: LoyaltyProfileCardProps) {
	const { data: loyalty, isLoading } = useCustomerLoyaltySummary(customerId);

	if (isLoading) {
		return (
			<Card>
				<CardContent className="py-8 flex justify-center">
					<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
				</CardContent>
			</Card>
		);
	}

	if (!loyalty?.settings?.isEnabled) {
		return null;
	}

	const programType = loyalty.settings.activeProgramType;
	const progressToNext = loyalty.nextTier
		? Math.min(
				100,
				(loyalty.customer.lifetimeSpend /
					loyalty.nextTier.minimumLifetimeSpend) *
					100,
			)
		: 100;

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-lg">Loyalty Program</CardTitle>
				<CardDescription>
					{programType === "cashback" && "Cashback wallet balance"}
					{programType === "tier" && "Membership tier & benefits"}
					{programType === "points" && "Points balance & rewards"}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
					<div>
						<p className="text-xs text-muted-foreground">Lifetime Spend</p>
						<p className="text-lg font-semibold">
							₦{loyalty.customer.lifetimeSpend.toLocaleString()}
						</p>
					</div>
					{(programType === "cashback" || programType === "tier") && (
						<div>
							<p className="text-xs text-muted-foreground">Wallet Balance</p>
							<p className="text-lg font-semibold text-green-600">
								₦{loyalty.customer.walletBalance.toLocaleString()}
							</p>
						</div>
					)}
					{programType === "points" && (
						<div>
							<p className="text-xs text-muted-foreground">Points Balance</p>
							<p className="text-lg font-semibold text-primary">
								{loyalty.customer.pointBalance.toLocaleString()}
							</p>
						</div>
					)}
					{programType === "tier" && loyalty.tier && (
						<div>
							<p className="text-xs text-muted-foreground">Current Tier</p>
							<Badge className="mt-1">{loyalty.tier.name}</Badge>
							{loyalty.tier.priorityService && (
								<Badge variant="outline" className="ml-1 mt-1">
									Priority
								</Badge>
							)}
						</div>
					)}
				</div>

				{programType === "tier" && loyalty.nextTier && (
					<div className="space-y-2">
						<div className="flex justify-between text-sm">
							<span>Progress to {loyalty.nextTier.name}</span>
							<span>
								₦{loyalty.nextTier.amountToReach.toLocaleString()} to go
							</span>
						</div>
						<Progress value={progressToNext} />
					</div>
				)}

				{loyalty.tier?.benefitsNotes && (
					<p className="text-sm text-muted-foreground">
						{loyalty.tier.benefitsNotes}
					</p>
				)}

				{loyalty.recentTransactions.length > 0 && (
					<div className="space-y-2">
						<p className="text-sm font-medium">Recent Activity</p>
						<div className="space-y-1 max-h-40 overflow-y-auto">
							{loyalty.recentTransactions.slice(0, 5).map((txn) => (
								<div
									key={txn._id}
									className="flex justify-between text-xs border-b pb-1"
								>
									<span className="text-muted-foreground truncate flex-1">
										{txn.description}
									</span>
									<span className="ml-2 shrink-0">
										{txn.amount
											? `₦${txn.amount.toLocaleString()}`
											: txn.points
												? `${txn.points} pts`
												: ""}
									</span>
								</div>
							))}
						</div>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
