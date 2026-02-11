import { useState, useCallback } from "react";
import { productSalesApi } from "../api/productSalesApi";

export interface UseResendReceiptReturn {
  resendReceipt: (
    saleId: string,
    email?: string,
  ) => Promise<{ success: boolean; error?: string }>;
  resendingEmail: string | null;
}

export function useResendReceipt(): UseResendReceiptReturn {
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);

  const resendReceipt = useCallback(
    async (
      saleId: string,
      email?: string,
    ): Promise<{ success: boolean; error?: string }> => {
      const key = email ?? saleId;
      setResendingEmail(key);
      try {
        const response = await productSalesApi.resendReceipt(saleId, {
          ...(email && { email_receipt: email }),
        });
        if (response.data.success) {
          return { success: true };
        }
        return {
          success: false,
          error: response.data.message ?? "Failed to resend receipt",
        };
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ?? "Failed to resend receipt";
        return { success: false, error: message };
      } finally {
        setResendingEmail(null);
      }
    },
    [],
  );

  return { resendReceipt, resendingEmail };
}
