/**
 * Builds a self-contained HTML document for printing sales receipts.
 * Optimised for 80mm thermal printers (high contrast, no grey fills).
 */

export function escapeHtml(raw: string | number | undefined | null): string {
	if (raw === undefined || raw === null) return "";
	return String(raw)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function formatReceiptCurrency(amount: number): string {
	return new Intl.NumberFormat("en-NG", {
		style: "currency",
		currency: "NGN",
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	}).format(Number.isFinite(amount) ? amount : 0);
}

/** Default terms shown at the bottom of printed receipts. Override via build options. */
export const DEFAULT_RECEIPT_TERMS: string[] = [
	"All sales are final. Returns or exchanges are only accepted for faulty items within the stated warranty period, with this receipt.",
	"Devices must be returned with the same IMEI/serial number shown on this receipt.",
	"Trade-in and swap values are final once accepted and recorded on this receipt.",
	"MickkyStore is not responsible for personal data left on returned or traded devices.",
	"Warranty does not cover physical damage, liquid damage, or unauthorised repairs.",
];

export interface SalesReceiptPrintValues {
	reference?: string;
	customer_name?: string;
	customer_phone_number?: string;
	customer_address?: string;
	payment_mode?: string;
	bank?: string;
	customer_note?: string;
}

export interface SalesReceiptPrintSellerRow {
	product_name: string;
	quantity: number;
	price?: number;
	selectedImeis?: string[];
}

export interface SalesReceiptPrintBuyerRow {
	itemName: string;
	quantity: number;
	costPrice?: number;
	tax?: number;
}

export interface BuildSalesReceiptPrintHtmlOptions {
	values: SalesReceiptPrintValues;
	branchName?: string;
	salesType: "sale" | "swap";
	sellerItems: SalesReceiptPrintSellerRow[];
	buyerItems: SalesReceiptPrintBuyerRow[];
	subTotal: number;
	buyerItemsTotal: number;
	swapNetSubTotal: number;
	swapVAT: number;
	deliveryFee: number;
	totalDiscount: number;
	counterBalance: number;
	total: number;
	/** Custom terms lines; defaults to DEFAULT_RECEIPT_TERMS */
	termsAndConditions?: string[];
}

function displayOrDash(value: string | undefined): string {
	const t = value?.trim();
	return t ? escapeHtml(t) : "—";
}

function renderTermsList(terms: string[]): string {
	return terms
		.map((line, index) => `<li>${escapeHtml(line)}</li>`)
		.join("");
}

export function buildSalesReceiptPrintHtml(
	opts: BuildSalesReceiptPrintHtmlOptions,
): string {
	const e = escapeHtml;
	const fc = formatReceiptCurrency;
	const {
		values,
		branchName,
		salesType,
		sellerItems,
		buyerItems,
		subTotal,
		buyerItemsTotal,
		swapNetSubTotal,
		swapVAT,
		deliveryFee,
		totalDiscount,
		counterBalance,
		total,
		termsAndConditions = DEFAULT_RECEIPT_TERMS,
	} = opts;

	const ref = e(values.reference ?? "");
	const dateStr = new Date().toLocaleDateString("en-NG", {
		year: "numeric",
		month: "long",
		day: "numeric",
	});
	const dateTimeStr = new Date().toLocaleString("en-NG");

	const sellerRowsHtml = sellerItems
		.map((item) => {
			const name = e(item.product_name);
			const qty = e(item.quantity);
			const unit = fc(item.price || 0);
			const line = fc((item.price || 0) * item.quantity);
			const imeiRow =
				item.selectedImeis && item.selectedImeis.length > 0
					? `<tr class="imei-row"><td colspan="4"><strong>IMEI/SKU:</strong> ${item.selectedImeis.map((i) => e(i)).join(", ")}</td></tr>`
					: "";
			return `<tr>
          <td>${name}</td>
          <td class="center">${qty}</td>
          <td class="right">${unit}</td>
          <td class="right">${line}</td>
        </tr>${imeiRow}`;
		})
		.join("");

	const buyerRowsHtml =
		salesType === "swap" && buyerItems.length > 0
			? buyerItems
					.map(
						(item) => `<tr>
          <td>${e(item.itemName)}</td>
          <td class="center">${e(item.quantity)}</td>
          <td class="right" colspan="2">${fc((item.costPrice || 0) * item.quantity)}</td>
        </tr>`,
					)
					.join("")
			: "";

	const swapTableSection =
		salesType === "swap" && buyerItems.length > 0
			? `<div class="block">
        <p class="block-title">Trade-in items (received)</p>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th class="center">Qty</th>
              <th class="right" colspan="2">Credit</th>
            </tr>
          </thead>
          <tbody>${buyerRowsHtml}</tbody>
        </table>
      </div>`
			: "";

	const totalsSwap =
		salesType === "swap"
			? `
        <div class="row"><span>Items sold</span><span>${fc(subTotal)}</span></div>
        <div class="row"><span>Trade-in credit</span><span>-${fc(buyerItemsTotal)}</span></div>
        <div class="row bold"><span>Sub total</span><span>${fc(swapNetSubTotal)}</span></div>
        <div class="row"><span>VAT (trade-in)</span><span>${fc(swapVAT)}</span></div>
        ${deliveryFee > 0 ? `<div class="row"><span>Delivery fee</span><span>${fc(deliveryFee)}</span></div>` : ""}`
			: `
        <div class="row"><span>Subtotal</span><span>${fc(subTotal)}</span></div>
        ${deliveryFee > 0 ? `<div class="row"><span>Delivery fee</span><span>${fc(deliveryFee)}</span></div>` : ""}`;

	const discountRow =
		totalDiscount > 0
			? `<div class="row"><span>Discount</span><span>-${fc(totalDiscount)}</span></div>`
			: "";
	const counterRow =
		counterBalance > 0
			? `<div class="row"><span>Counter balance</span><span>-${fc(counterBalance)}</span></div>`
			: "";

	const noteSection = values.customer_note?.trim()
		? `<div class="note"><strong>Note:</strong> ${e(values.customer_note)}</div>`
		: "";

	const bankRow = values.bank?.trim()
		? `<div class="row"><span class="label">Bank</span><span>${e(values.bank)}</span></div>`
		: "";

	const branchRow = branchName
		? `<div class="row"><span class="label">Branch</span><span>${e(branchName)}</span></div>`
		: "";

	const saleTypeLabel =
		salesType === "swap" ? "SWAP TRANSACTION" : "STANDARD SALE";

	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Receipt ${ref}</title>
  <style>
    /* Thermal-friendly: black text only, no grey fills */
    @page {
      size: 80mm auto;
      margin: 2mm 3mm;
    }
    @media print {
      html, body {
        width: 80mm;
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
        color: #000 !important;
        -webkit-print-color-adjust: economy;
        print-color-adjust: economy;
      }
    }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0 auto;
      padding: 4mm 3mm;
      max-width: 80mm;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11px;
      line-height: 1.4;
      color: #000;
      background: #fff;
    }
    .receipt { width: 100%; }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: bold; }
    .divider {
      border: none;
      border-top: 1px dashed #000;
      margin: 8px 0;
    }
    .divider-solid {
      border: none;
      border-top: 2px solid #000;
      margin: 8px 0;
    }
    .header { text-align: center; margin-bottom: 6px; }
    .brand {
      margin: 0;
      font-size: 15px;
      font-weight: bold;
      letter-spacing: 0.08em;
    }
    .subtitle {
      margin: 2px 0 0;
      font-size: 10px;
      font-weight: bold;
    }
    .type-badge {
      display: inline-block;
      margin-top: 6px;
      padding: 2px 8px;
      font-size: 9px;
      font-weight: bold;
      letter-spacing: 0.05em;
      border: 2px solid #000;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin: 2px 0;
      font-size: 11px;
    }
    .row .label { font-weight: bold; flex-shrink: 0; }
    .row span:last-child {
      text-align: right;
      word-break: break-word;
    }
    .block { margin: 8px 0; }
    .block-title {
      margin: 0 0 4px;
      font-size: 10px;
      font-weight: bold;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
      table-layout: fixed;
    }
    table th {
      font-weight: bold;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      padding: 4px 2px;
      border-top: 2px solid #000;
      border-bottom: 2px solid #000;
      text-align: left;
    }
    table td {
      padding: 4px 2px;
      border-bottom: 1px solid #000;
      vertical-align: top;
      word-break: break-word;
    }
    .imei-row td {
      font-size: 9px;
      border-bottom: 1px dashed #000;
    }
    .totals { margin-top: 6px; }
    .total-due {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 8px;
      padding: 6px 4px;
      font-size: 13px;
      font-weight: bold;
      border: 2px solid #000;
    }
    .note {
      margin-top: 8px;
      padding: 6px 4px;
      font-size: 10px;
      border: 1px dashed #000;
      word-break: break-word;
    }
    .terms {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed #000;
      font-size: 8.5px;
      line-height: 1.35;
    }
    .terms-title {
      margin: 0 0 4px;
      font-size: 9px;
      font-weight: bold;
      text-align: center;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .terms ol {
      margin: 0;
      padding-left: 14px;
    }
    .terms li { margin-bottom: 3px; }
    .footer {
      margin-top: 10px;
      padding-top: 6px;
      border-top: 1px dashed #000;
      text-align: center;
      font-size: 9px;
      font-weight: bold;
    }
    .footer p { margin: 2px 0; }
  </style>
</head>
<body>
  <div class="receipt">
    <header class="header">
      <p class="brand">MICKKYSTORE</p>
      <p class="subtitle">SALES RECEIPT</p>
      <div class="type-badge">${saleTypeLabel}</div>
    </header>

    <hr class="divider-solid" />

    <div class="block">
      <div class="row"><span class="label">Receipt #</span><span>${ref}</span></div>
      <div class="row"><span class="label">Date</span><span>${e(dateStr)}</span></div>
      ${branchRow}
    </div>

    <hr class="divider" />

    <div class="block">
      <p class="block-title">Customer</p>
      <div class="row"><span class="label">Name</span><span>${displayOrDash(values.customer_name)}</span></div>
      <div class="row"><span class="label">Phone</span><span>${displayOrDash(values.customer_phone_number)}</span></div>
      <div class="row"><span class="label">Address</span><span>${displayOrDash(values.customer_address)}</span></div>
    </div>

    <hr class="divider" />

    <div class="block">
      <p class="block-title">Payment</p>
      <div class="row"><span class="label">Mode</span><span>${e(values.payment_mode ?? "—")}</span></div>
      ${bankRow}
      <div class="row"><span class="label">Reference</span><span>${ref}</span></div>
    </div>

    <hr class="divider" />

    <div class="block">
      <p class="block-title">Items sold</p>
      <table>
        <thead>
          <tr>
            <th style="width:40%">Item</th>
            <th class="center" style="width:12%">Qty</th>
            <th class="right" style="width:24%">Unit</th>
            <th class="right" style="width:24%">Total</th>
          </tr>
        </thead>
        <tbody>
          ${sellerRowsHtml || `<tr><td colspan="4" class="center">No line items</td></tr>`}
        </tbody>
      </table>
    </div>

    ${swapTableSection}

    <div class="totals">
      ${totalsSwap}
      ${discountRow}
      ${counterRow}
      <div class="total-due"><span>TOTAL DUE</span><span>${fc(total)}</span></div>
    </div>

    ${noteSection}

    <div class="terms">
      <p class="terms-title">Terms &amp; Conditions</p>
      <ol>${renderTermsList(termsAndConditions)}</ol>
    </div>

    <footer class="footer">
      <p>Thank you for your business.</p>
      <p>Please retain this receipt for your records.</p>
      <p>Printed: ${e(dateTimeStr)}</p>
    </footer>
  </div>
</body>
</html>`;
}
