import { z } from "zod";
import type { CreateCustomerRequest } from "@/api/customersApi";

/** Zod schema for optional customer email (empty string is allowed). */
export const optionalCustomerEmailSchema = z
	.string()
	.refine((val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
		message: "Invalid email address",
	})
	.optional();

/** Omit email from the API payload when blank so the backend treats it as optional. */
export function sanitizeCreateCustomerRequest(
	customerData: CreateCustomerRequest,
): CreateCustomerRequest {
	const { email, ...rest } = customerData;
	const payload: CreateCustomerRequest = { ...rest };
	const trimmedEmail = email?.trim();
	if (trimmedEmail) {
		payload.email = trimmedEmail;
	}
	return payload;
}
