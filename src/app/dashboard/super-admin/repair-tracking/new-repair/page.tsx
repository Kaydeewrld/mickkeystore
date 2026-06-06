"use client";

import { NewRepairRequestForm } from "@/components/repairs/NewRepairRequestForm";

export default function RepairRequestForm() {
	return (
		<NewRepairRequestForm successRedirectPath="/dashboard/super-admin/repair-tracking" />
	);
}
