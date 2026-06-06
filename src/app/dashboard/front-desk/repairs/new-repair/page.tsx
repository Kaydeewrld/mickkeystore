"use client";

import { NewRepairRequestForm } from "@/components/repairs/NewRepairRequestForm";

export default function RepairRequestForm() {
	return (
		<NewRepairRequestForm successRedirectPath="/dashboard/front-desk/repairs" />
	);
}
