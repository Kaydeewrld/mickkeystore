import type { Activity } from "@/api/customersApi";

/** Safe display label for sale line items (handles missing/deleted products). */
export function getActivityItemNames(activity: Activity): string {
	if (!Array.isArray(activity.seller_item) || activity.seller_item.length === 0) {
		return activity.sales_receipt || "Sale";
	}

	return activity.seller_item
		.map((item) => {
			const product = item?.product_id;
			if (product && typeof product === "object" && "itemName" in product) {
				return product.itemName || "Unknown item";
			}
			return "Unknown item";
		})
		.join(", ");
}

export function formatActivityStatus(status?: string | null): string {
	if (!status) return "Unknown";
	return status.charAt(0).toUpperCase() + status.slice(1);
}

export function formatActivityAmount(total?: number | null): string {
	return `₦${(total ?? 0).toLocaleString()}`;
}
