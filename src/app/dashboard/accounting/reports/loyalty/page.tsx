"use client";

import React from "react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { useLoyaltyReports } from "@/hooks/useLoyaltyProgram";
import { useReportsFilterStore } from "@/stores/reports-filter-store";

export default function LoyaltyReportsPage() {
	const { branch, year, month } = useReportsFilterStore();

	const monthMap: Record<string, string> = {
		January: "01",
		February: "02",
		March: "03",
		April: "04",
		May: "05",
		June: "06",
		July: "07",
		August: "08",
		September: "09",
		October: "10",
		November: "11",
		December: "12",
	};

	const startDate =
		year && month
			? `${year}-${monthMap[month] || "01"}-01`
			: undefined;

	const { data: reports, isLoading } = useLoyaltyReports({
		branch: branch !== "All Branches" ? branch : undefined,
		start_date: startDate,
	});

	if (isLoading) {
		return (
			<div className="flex justify-center py-12">
				<Loader2 className="h-8 w-8 animate-spin" />
			</div>
		);
	}

	const summary = reports?.summary;

	return (
		<div className="space-y-6">
			<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Transactions</CardDescription>
						<CardTitle className="text-2xl">
							{summary?.totalTransactions ?? 0}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Cashback Earned</CardDescription>
						<CardTitle className="text-2xl">
							₦{(summary?.totalCashbackEarned ?? 0).toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Wallet Redeemed</CardDescription>
						<CardTitle className="text-2xl">
							₦{(summary?.totalWalletRedeemed ?? 0).toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Points Earned</CardDescription>
						<CardTitle className="text-2xl">
							{(summary?.totalPointsEarned ?? 0).toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Points Redeemed</CardDescription>
						<CardTitle className="text-2xl">
							{(summary?.totalPointsRedeemed ?? 0).toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Tier Upgrades</CardDescription>
						<CardTitle className="text-2xl">
							{summary?.tierUpgrades ?? 0}
						</CardTitle>
					</CardHeader>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Top Loyalty Customers</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Customer</TableHead>
								<TableHead>Transactions</TableHead>
								<TableHead>Total Earned</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{(reports?.topCustomers || []).map((c) => (
								<TableRow key={c.customerId}>
									<TableCell>{c.customerName}</TableCell>
									<TableCell>{c.transactionCount}</TableCell>
									<TableCell>₦{c.totalEarned.toLocaleString()}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
