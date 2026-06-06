"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, RefreshCw } from "lucide-react";
import {
	useLoyaltySettings,
	useLoyaltySettingsOperations,
	useLoyaltyTiers,
	useLoyaltyTierOperations,
	useRedemptionLevels,
	useRedemptionLevelOperations,
	useLoyaltyAuditLogs,
	useLoyaltyBackfill,
} from "@/hooks/useLoyaltyProgram";
import type { LoyaltyProgramType, LoyaltyTier } from "@/api/loyaltyProgramApi";

const PROGRAM_LABELS: Record<LoyaltyProgramType, string> = {
	cashback: "Cashback Rewards",
	tier: "Tier-Based Membership",
	points: "Points Rewards",
};

export default function LoyaltyProgramPage() {
	const { data: settings, isLoading } = useLoyaltySettings();
	const { updateSettings } = useLoyaltySettingsOperations();
	const { data: tiers = [], isLoading: tiersLoading } = useLoyaltyTiers();
	const { createTier, updateTier, deleteTier } = useLoyaltyTierOperations();
	const { data: levels = [], isLoading: levelsLoading } =
		useRedemptionLevels();
	const { createLevel, updateLevel, deleteLevel } =
		useRedemptionLevelOperations();
	const { data: auditData } = useLoyaltyAuditLogs();
	const { backfill } = useLoyaltyBackfill();

	const [tierDialogOpen, setTierDialogOpen] = useState(false);
	const [levelDialogOpen, setLevelDialogOpen] = useState(false);
	const [editingTier, setEditingTier] = useState<LoyaltyTier | null>(null);
	const [tierForm, setTierForm] = useState({
		name: "",
		minimumLifetimeSpend: "",
		cashbackPercentage: "",
		voucherAmount: "",
		priorityService: false,
		benefitsNotes: "",
		sortOrder: "0",
	});
	const [levelForm, setLevelForm] = useState({
		name: "",
		pointsRequired: "",
		rewardValue: "",
		description: "",
		sortOrder: "0",
	});

	const [localCashback, setLocalCashback] = useState({
		percentage: "0",
		minimumPurchaseAmount: "0",
		walletExpiryDays: "365",
	});
	const [localPoints, setLocalPoints] = useState({
		nairaPerPoint: "1000",
		pointExpiryDays: "365",
	});

	React.useEffect(() => {
		if (settings) {
			setLocalCashback({
				percentage: String(settings.cashback?.percentage ?? 0),
				minimumPurchaseAmount: String(
					settings.cashback?.minimumPurchaseAmount ?? 0,
				),
				walletExpiryDays: String(settings.cashback?.walletExpiryDays ?? 365),
			});
			setLocalPoints({
				nairaPerPoint: String(settings.points?.nairaPerPoint ?? 1000),
				pointExpiryDays: String(settings.points?.pointExpiryDays ?? 365),
			});
		}
	}, [settings]);

	const handleSaveSettings = async (
		overrides: Partial<{
			isEnabled: boolean;
			activeProgramType: LoyaltyProgramType | null;
		}> = {},
	) => {
		await updateSettings.mutateAsync({
			isEnabled: overrides.isEnabled ?? settings?.isEnabled,
			activeProgramType:
				overrides.activeProgramType ?? settings?.activeProgramType ?? null,
			cashback: {
				percentage: parseFloat(localCashback.percentage) || 0,
				minimumPurchaseAmount:
					parseFloat(localCashback.minimumPurchaseAmount) || 0,
				walletExpiryDays: parseInt(localCashback.walletExpiryDays, 10) || 365,
			},
			points: {
				nairaPerPoint: parseFloat(localPoints.nairaPerPoint) || 1000,
				pointExpiryDays: parseInt(localPoints.pointExpiryDays, 10) || 365,
			},
		});
	};

	const handleActivateProgram = async (type: LoyaltyProgramType) => {
		await handleSaveSettings({ isEnabled: true, activeProgramType: type });
		toast.success(`${PROGRAM_LABELS[type]} is now active`);
	};

	const openTierDialog = (tier?: LoyaltyTier) => {
		if (tier) {
			setEditingTier(tier);
			setTierForm({
				name: tier.name,
				minimumLifetimeSpend: String(tier.minimumLifetimeSpend),
				cashbackPercentage: String(tier.cashbackPercentage),
				voucherAmount: String(tier.voucherAmount),
				priorityService: tier.priorityService,
				benefitsNotes: tier.benefitsNotes || "",
				sortOrder: String(tier.sortOrder),
			});
		} else {
			setEditingTier(null);
			setTierForm({
				name: "",
				minimumLifetimeSpend: "",
				cashbackPercentage: "0",
				voucherAmount: "0",
				priorityService: false,
				benefitsNotes: "",
				sortOrder: "0",
			});
		}
		setTierDialogOpen(true);
	};

	const saveTier = async () => {
		const payload = {
			name: tierForm.name,
			minimumLifetimeSpend: parseFloat(tierForm.minimumLifetimeSpend) || 0,
			cashbackPercentage: parseFloat(tierForm.cashbackPercentage) || 0,
			voucherAmount: parseFloat(tierForm.voucherAmount) || 0,
			priorityService: tierForm.priorityService,
			benefitsNotes: tierForm.benefitsNotes,
			sortOrder: parseInt(tierForm.sortOrder, 10) || 0,
			isActive: true,
		};
		if (editingTier) {
			await updateTier.mutateAsync({ id: editingTier._id, data: payload });
		} else {
			await createTier.mutateAsync(payload);
		}
		setTierDialogOpen(false);
	};

	const saveLevel = async () => {
		const payload = {
			name: levelForm.name,
			pointsRequired: parseInt(levelForm.pointsRequired, 10) || 0,
			rewardValue: parseFloat(levelForm.rewardValue) || 0,
			description: levelForm.description,
			sortOrder: parseInt(levelForm.sortOrder, 10) || 0,
			isActive: true,
		};
		await createLevel.mutateAsync(payload);
		setLevelDialogOpen(false);
		setLevelForm({
			name: "",
			pointsRequired: "",
			rewardValue: "",
			description: "",
			sortOrder: "0",
		});
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	return (
		<div className="p-6 space-y-6 max-w-7xl mx-auto">
			<div className="flex flex-col sm:flex-row justify-between items-start gap-4">
				<div>
					<h1 className="text-2xl font-bold">Loyalty Program</h1>
					<p className="text-muted-foreground text-sm mt-1">
						Configure cashback, tier membership, or points rewards. Only one
						program can be active at a time.
					</p>
				</div>
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						size="sm"
						onClick={() => backfill.mutate(undefined)}
						disabled={backfill.isPending}
					>
						<RefreshCw className="h-4 w-4 mr-2" />
						Backfill Customers
					</Button>
					<div className="flex items-center gap-2">
						<Switch
							checked={settings?.isEnabled ?? false}
							onCheckedChange={(checked) =>
								handleSaveSettings({ isEnabled: checked })
							}
						/>
						<Label>Program Enabled</Label>
					</div>
				</div>
			</div>

			{settings?.activeProgramType && (
				<Badge variant="secondary" className="text-sm">
					Active: {PROGRAM_LABELS[settings.activeProgramType]}
				</Badge>
			)}

			<Tabs defaultValue="cashback">
				<TabsList className="grid w-full grid-cols-3">
					<TabsTrigger value="cashback">Cashback</TabsTrigger>
					<TabsTrigger value="tier">Tiers</TabsTrigger>
					<TabsTrigger value="points">Points</TabsTrigger>
				</TabsList>

				<TabsContent value="cashback" className="space-y-4 mt-4">
					<Card>
						<CardHeader>
							<CardTitle>Cashback Rewards</CardTitle>
							<CardDescription>
								Customers earn cashback on completed sales, credited to their
								wallet for future purchases.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<div className="space-y-2">
									<Label>Cashback Percentage (%)</Label>
									<Input
										type="number"
										min={0}
										max={100}
										value={localCashback.percentage}
										onChange={(e) =>
											setLocalCashback((p) => ({
												...p,
												percentage: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-2">
									<Label>Minimum Purchase (₦)</Label>
									<Input
										type="number"
										min={0}
										value={localCashback.minimumPurchaseAmount}
										onChange={(e) =>
											setLocalCashback((p) => ({
												...p,
												minimumPurchaseAmount: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-2">
									<Label>Wallet Expiry (days)</Label>
									<Input
										type="number"
										min={0}
										value={localCashback.walletExpiryDays}
										onChange={(e) =>
											setLocalCashback((p) => ({
												...p,
												walletExpiryDays: e.target.value,
											}))
										}
									/>
								</div>
							</div>
							<div className="flex gap-2">
								<Button onClick={() => handleSaveSettings()}>
									Save Cashback Settings
								</Button>
								<Button
									variant={
										settings?.activeProgramType === "cashback"
											? "secondary"
											: "default"
									}
									onClick={() => handleActivateProgram("cashback")}
								>
									{settings?.activeProgramType === "cashback"
										? "Currently Active"
										: "Activate Cashback Program"}
								</Button>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="tier" className="space-y-4 mt-4">
					<Card>
						<CardHeader className="flex flex-row items-center justify-between">
							<div>
								<CardTitle>Tier-Based Membership</CardTitle>
								<CardDescription>
									Customers are automatically placed in tiers based on lifetime
									spending.
								</CardDescription>
							</div>
							<div className="flex gap-2">
								<Button size="sm" onClick={() => openTierDialog()}>
									<Plus className="h-4 w-4 mr-1" /> Add Tier
								</Button>
								<Button
									size="sm"
									variant={
										settings?.activeProgramType === "tier"
											? "secondary"
											: "default"
									}
									onClick={() => handleActivateProgram("tier")}
								>
									{settings?.activeProgramType === "tier"
										? "Active"
										: "Activate"}
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{tiersLoading ? (
								<Loader2 className="h-6 w-6 animate-spin" />
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Name</TableHead>
											<TableHead>Min Spend</TableHead>
											<TableHead>Cashback %</TableHead>
											<TableHead>Voucher</TableHead>
											<TableHead>Priority</TableHead>
											<TableHead>Benefits</TableHead>
											<TableHead />
										</TableRow>
									</TableHeader>
									<TableBody>
										{tiers.map((tier) => (
											<TableRow key={tier._id}>
												<TableCell className="font-medium">
													{tier.name}
												</TableCell>
												<TableCell>
													₦{tier.minimumLifetimeSpend.toLocaleString()}
												</TableCell>
												<TableCell>{tier.cashbackPercentage}%</TableCell>
												<TableCell>
													₦{tier.voucherAmount.toLocaleString()}
												</TableCell>
												<TableCell>
													{tier.priorityService ? "Yes" : "No"}
												</TableCell>
												<TableCell className="max-w-[200px] truncate">
													{tier.benefitsNotes || "—"}
												</TableCell>
												<TableCell>
													<div className="flex gap-1">
														<Button
															size="sm"
															variant="ghost"
															onClick={() => openTierDialog(tier)}
														>
															Edit
														</Button>
														<Button
															size="sm"
															variant="ghost"
															onClick={() => deleteTier.mutate(tier._id)}
														>
															<Trash2 className="h-4 w-4 text-destructive" />
														</Button>
													</div>
												</TableCell>
											</TableRow>
										))}
										{tiers.length === 0 && (
											<TableRow>
												<TableCell
													colSpan={7}
													className="text-center text-muted-foreground"
												>
													No tiers configured yet
												</TableCell>
											</TableRow>
										)}
									</TableBody>
								</Table>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="points" className="space-y-4 mt-4">
					<Card>
						<CardHeader>
							<CardTitle>Points Earning Rules</CardTitle>
							<CardDescription>
								Define how customers earn points from purchases.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label>Spend per Point (₦)</Label>
									<Input
										type="number"
										min={1}
										value={localPoints.nairaPerPoint}
										onChange={(e) =>
											setLocalPoints((p) => ({
												...p,
												nairaPerPoint: e.target.value,
											}))
										}
										placeholder="1000"
									/>
									<p className="text-xs text-muted-foreground">
										e.g. ₦1,000 spent = 1 point
									</p>
								</div>
								<div className="space-y-2">
									<Label>Point Expiry (days)</Label>
									<Input
										type="number"
										min={0}
										value={localPoints.pointExpiryDays}
										onChange={(e) =>
											setLocalPoints((p) => ({
												...p,
												pointExpiryDays: e.target.value,
											}))
										}
									/>
								</div>
							</div>
							<div className="flex gap-2">
								<Button onClick={() => handleSaveSettings()}>
									Save Points Settings
								</Button>
								<Button
									variant={
										settings?.activeProgramType === "points"
											? "secondary"
											: "default"
									}
									onClick={() => handleActivateProgram("points")}
								>
									{settings?.activeProgramType === "points"
										? "Currently Active"
										: "Activate Points Program"}
								</Button>
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="flex flex-row items-center justify-between">
							<div>
								<CardTitle>Redemption Levels</CardTitle>
								<CardDescription>
									Customers redeem points for discounts at checkout.
								</CardDescription>
							</div>
							<Button size="sm" onClick={() => setLevelDialogOpen(true)}>
								<Plus className="h-4 w-4 mr-1" /> Add Level
							</Button>
						</CardHeader>
						<CardContent>
							{levelsLoading ? (
								<Loader2 className="h-6 w-6 animate-spin" />
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Name</TableHead>
											<TableHead>Points Required</TableHead>
											<TableHead>Reward Value</TableHead>
											<TableHead>Description</TableHead>
											<TableHead />
										</TableRow>
									</TableHeader>
									<TableBody>
										{levels.map((level) => (
											<TableRow key={level._id}>
												<TableCell>{level.name}</TableCell>
												<TableCell>{level.pointsRequired}</TableCell>
												<TableCell>
													₦{level.rewardValue.toLocaleString()}
												</TableCell>
												<TableCell>{level.description || "—"}</TableCell>
												<TableCell>
													<Button
														size="sm"
														variant="ghost"
														onClick={() => deleteLevel.mutate(level._id)}
													>
														<Trash2 className="h-4 w-4 text-destructive" />
													</Button>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			<Card>
				<CardHeader>
					<CardTitle>Configuration Audit Log</CardTitle>
					<CardDescription>
						Track changes to loyalty program settings.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Date</TableHead>
								<TableHead>Action</TableHead>
								<TableHead>Description</TableHead>
								<TableHead>User</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{(auditData?.auditLogs || []).map((log) => (
								<TableRow key={log._id}>
									<TableCell>
										{new Date(log.createdAt).toLocaleString()}
									</TableCell>
									<TableCell>{log.action}</TableCell>
									<TableCell>{log.description}</TableCell>
									<TableCell>
										{log.userId?.firstName} {log.userId?.lastName}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>

			<Dialog open={tierDialogOpen} onOpenChange={setTierDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>
							{editingTier ? "Edit Tier" : "Add Tier"}
						</DialogTitle>
					</DialogHeader>
					<div className="space-y-3">
						<div className="space-y-2">
							<Label>Tier Name</Label>
							<Input
								value={tierForm.name}
								onChange={(e) =>
									setTierForm((p) => ({ ...p, name: e.target.value }))
								}
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label>Min Lifetime Spend (₦)</Label>
								<Input
									type="number"
									value={tierForm.minimumLifetimeSpend}
									onChange={(e) =>
										setTierForm((p) => ({
											...p,
											minimumLifetimeSpend: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-2">
								<Label>Cashback %</Label>
								<Input
									type="number"
									value={tierForm.cashbackPercentage}
									onChange={(e) =>
										setTierForm((p) => ({
											...p,
											cashbackPercentage: e.target.value,
										}))
									}
								/>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label>Voucher Amount (₦)</Label>
								<Input
									type="number"
									value={tierForm.voucherAmount}
									onChange={(e) =>
										setTierForm((p) => ({
											...p,
											voucherAmount: e.target.value,
										}))
									}
								/>
							</div>
							<div className="flex items-center gap-2 pt-6">
								<Switch
									checked={tierForm.priorityService}
									onCheckedChange={(checked) =>
										setTierForm((p) => ({ ...p, priorityService: checked }))
									}
								/>
								<Label>Priority Service</Label>
							</div>
						</div>
						<div className="space-y-2">
							<Label>Additional Benefits</Label>
							<Textarea
								value={tierForm.benefitsNotes}
								onChange={(e) =>
									setTierForm((p) => ({ ...p, benefitsNotes: e.target.value }))
								}
							/>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setTierDialogOpen(false)}>
							Cancel
						</Button>
						<Button onClick={saveTier}>Save Tier</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<Dialog open={levelDialogOpen} onOpenChange={setLevelDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Add Redemption Level</DialogTitle>
					</DialogHeader>
					<div className="space-y-3">
						<div className="space-y-2">
							<Label>Level Name</Label>
							<Input
								value={levelForm.name}
								onChange={(e) =>
									setLevelForm((p) => ({ ...p, name: e.target.value }))
								}
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label>Points Required</Label>
								<Input
									type="number"
									value={levelForm.pointsRequired}
									onChange={(e) =>
										setLevelForm((p) => ({
											...p,
											pointsRequired: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-2">
								<Label>Reward Value (₦)</Label>
								<Input
									type="number"
									value={levelForm.rewardValue}
									onChange={(e) =>
										setLevelForm((p) => ({
											...p,
											rewardValue: e.target.value,
										}))
									}
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label>Description</Label>
							<Input
								value={levelForm.description}
								onChange={(e) =>
									setLevelForm((p) => ({ ...p, description: e.target.value }))
								}
							/>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setLevelDialogOpen(false)}>
							Cancel
						</Button>
						<Button onClick={saveLevel}>Save Level</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
