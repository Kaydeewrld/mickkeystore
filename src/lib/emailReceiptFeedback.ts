import { toast } from "sonner";

export interface EmailReceiptStatus {
	requested: boolean;
	sent: boolean;
	recipients?: string[];
	error?: string;
}

export function notifyEmailReceiptStatus(
	status?: EmailReceiptStatus,
): void {
	if (!status?.requested) return;

	if (status.sent) {
		const recipients = status.recipients?.join(", ") || "recipient(s)";
		toast.success(`Receipt emailed to ${recipients}`);
		return;
	}

	toast.warning(
		status.error
			? `Receipt saved, but email failed: ${status.error}`
			: "Receipt saved, but the email could not be sent. Check email settings on Render.",
	);
}
