/**
 * Builds a self-contained HTML document for printing sales receipts.
 * Escapes all user-provided text for safe embedding in HTML.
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
}

function displayOrDash(value: string | undefined): string {
	const t = value?.trim();
	return t ? escapeHtml(t) : "—";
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
					? `<tr class="imei-row"><td colspan="4"><span class="imei-label">IMEI/SKU:</span> <span class="imei-value">${item.selectedImeis.map((i) => e(i)).join(" · ")}</span></td></tr>`
					: "";
			return `<tr>
          <td class="col-item">${name}</td>
          <td class="col-qty">${qty}</td>
          <td class="col-num">${unit}</td>
          <td class="col-num">${line}</td>
        </tr>${imeiRow}`;
		})
		.join("");

	const buyerRowsHtml =
		salesType === "swap" && buyerItems.length > 0
			? buyerItems
					.map(
						(item) => `<tr>
          <td class="col-item">${e(item.itemName)}</td>
          <td class="col-qty">${e(item.quantity)}</td>
          <td class="col-num" colspan="2">${fc((item.costPrice || 0) * item.quantity)}</td>
        </tr>`,
					)
					.join("")
			: "";

	const swapTableSection =
		salesType === "swap" && buyerItems.length > 0
			? `<div class="section">
        <div class="section-title">Trade-in items (received)</div>
        <table class="items-table swap-table">
          <colgroup>
            <col class="w-item" /><col class="w-qty" /><col class="w-num" span="2" />
          </colgroup>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th class="text-right" colspan="2">Credit value</th>
            </tr>
          </thead>
          <tbody>${buyerRowsHtml}</tbody>
        </table>
      </div>`
			: "";

	const totalsSwap =
		salesType === "swap"
			? `
        <div class="total-row"><span>Items sold to customer</span><span>${fc(subTotal)}</span></div>
        <div class="total-row"><span>Trade-in credit</span><span>−${fc(buyerItemsTotal)}</span></div>
        <div class="total-row subline"><span>Sub total</span><span>${fc(swapNetSubTotal)}</span></div>
        <div class="total-row"><span>VAT (on trade-in)</span><span>${fc(swapVAT)}</span></div>
        ${deliveryFee > 0 ? `<div class="total-row"><span>Delivery fee</span><span>${fc(deliveryFee)}</span></div>` : ""}`
			: `
        <div class="total-row"><span>Subtotal</span><span>${fc(subTotal)}</span></div>
        ${deliveryFee > 0 ? `<div class="total-row"><span>Delivery fee</span><span>${fc(deliveryFee)}</span></div>` : ""}`;

	const discountRow =
		totalDiscount > 0
			? `<div class="total-row muted"><span>Discount</span><span>−${fc(totalDiscount)}</span></div>`
			: "";
	const counterRow =
		counterBalance > 0
			? `<div class="total-row muted"><span>Counter balance</span><span>−${fc(counterBalance)}</span></div>`
			: "";

	const noteSection = values.customer_note?.trim()
		? `<div class="note"><strong>Note:</strong> ${e(values.customer_note)}</div>`
		: "";

	const branchMeta = branchName
		? `<div class="meta-cell"><span class="meta-label">Branch</span><span class="meta-value">${e(branchName)}</span></div>`
		: "";

	const bankRow = values.bank?.trim()
		? `<div class="info-row"><span class="label">Bank</span><span class="value">${e(values.bank)}</span></div>`
		: "";

	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Receipt ${ref}</title>
  <style>
    html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @media print {
      @page { size: A4 portrait; margin: 10mm 12mm; }
      body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
    }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 14px 12px;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 11px;
      line-height: 1.45;
      color: #1a1a1a;
      background: #fff;
    }
    .receipt {
      max-width: 720px;
      margin: 0 auto;
    }
    .header {
      text-align: center;
      padding-bottom: 10px;
      margin-bottom: 12px;
      border-bottom: 2px solid #1a1a1a;
    }
    .header h1 {
      margin: 0 0 4px;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.12em;
    }
    .header .tagline { font-size: 10px; color: #555; margin: 0; }
    .type-pill {
      display: inline-block;
      margin-top: 8px;
      padding: 3px 10px;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      border-radius: 3px;
      background: #1a1a1a;
      color: #fff;
    }
    .meta-bar {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 8px 16px;
      padding: 10px 12px;
      margin-bottom: 14px;
      background: #f4f4f5;
      border-radius: 4px;
      border: 1px solid #e4e4e7;
    }
    .meta-cell { display: flex; flex-direction: column; gap: 2px; }
    .meta-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.05em; color: #71717a; }
    .meta-value { font-weight: 700; font-size: 11px; word-break: break-word; }
    .panel {
      border: 1px solid #e4e4e7;
      border-radius: 4px;
      padding: 10px 12px;
      margin-bottom: 12px;
      background: #fafafa;
    }
    .panel-title {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #52525b;
      margin: 0 0 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e4e4e7;
    }
    .info-row {
      display: grid;
      grid-template-columns: 88px 1fr;
      gap: 6px 10px;
      margin-bottom: 4px;
      font-size: 11px;
      align-items: start;
    }
    .info-row .label { color: #71717a; }
    .info-row .value { font-weight: 600; word-break: break-word; overflow-wrap: anywhere; }
    .section { margin-bottom: 12px; page-break-inside: avoid; }
    .section-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin: 0 0 6px;
      color: #3f3f46;
    }
    table.items-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 10px;
      margin-bottom: 4px;
    }
    .w-item { width: 44%; }
    .w-qty { width: 10%; }
    .w-num { width: 23%; }
    .swap-table .w-item { width: 52%; }
    .swap-table .w-qty { width: 12%; }
    table.items-table th {
      background: #1a1a1a;
      color: #fff;
      font-weight: 700;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 6px 8px;
      text-align: left;
      border: 1px solid #1a1a1a;
    }
    table.items-table td {
      padding: 6px 8px;
      border: 1px solid #e4e4e7;
      vertical-align: top;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    table.items-table tbody tr:nth-child(even) td { background: #fafafa; }
    .text-right { text-align: right; }
    .col-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .col-qty { text-align: center; font-variant-numeric: tabular-nums; }
    .imei-row td {
      background: #fffbeb !important;
      border-color: #fde68a !important;
      font-size: 9px;
    }
    .imei-label { font-weight: 700; color: #92400e; }
    .imei-value { font-family: ui-monospace, "Cascadia Code", monospace; font-size: 9px; }
    .totals {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 2px solid #1a1a1a;
      page-break-inside: avoid;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      padding: 3px 0;
      font-size: 11px;
    }
    .total-row span:first-child { flex: 1; min-width: 0; }
    .total-row span:last-child {
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      text-align: right;
      white-space: nowrap;
    }
    .total-row.subline {
      font-weight: 800;
      padding-top: 4px;
      margin-top: 2px;
      border-top: 1px dashed #d4d4d8;
    }
    .total-row.muted { color: #52525b; font-size: 10px; }
    .total-final {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 10px;
      padding: 10px 12px;
      background: #1a1a1a;
      color: #fff;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 800;
    }
    .total-final span:last-child { font-variant-numeric: tabular-nums; }
    .note {
      margin-top: 12px;
      padding: 10px 12px;
      background: #fffbeb;
      border-left: 4px solid #f59e0b;
      border-radius: 0 4px 4px 0;
      font-size: 10px;
      word-break: break-word;
    }
    .footer {
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px dashed #d4d4d8;
      text-align: center;
      font-size: 9px;
      color: #71717a;
    }
  </style>
</head>
<body>
  <div class="receipt">
    <header class="header">
      <h1>SALES RECEIPT</h1>
      <p class="tagline">Thank you — please retain for your records</p>
      <div class="type-pill">${salesType === "swap" ? "Swap transaction" : "Standard sale"}</div>
    </header>

    <div class="meta-bar">
      <div class="meta-cell"><span class="meta-label">Receipt #</span><span class="meta-value">${ref}</span></div>
      <div class="meta-cell"><span class="meta-label">Date</span><span class="meta-value">${e(dateStr)}</span></div>
      ${branchMeta}
    </div>

    <div class="panel">
      <div class="panel-title">Customer</div>
      <div class="info-row"><span class="label">Name</span><span class="value">${displayOrDash(values.customer_name)}</span></div>
      <div class="info-row"><span class="label">Phone</span><span class="value">${displayOrDash(values.customer_phone_number)}</span></div>
      <div class="info-row"><span class="label">Address</span><span class="value">${displayOrDash(values.customer_address)}</span></div>
    </div>

    <div class="panel">
      <div class="panel-title">Payment</div>
      <div class="info-row"><span class="label">Mode</span><span class="value">${e(values.payment_mode ?? "—")}</span></div>
      ${bankRow}
      <div class="info-row"><span class="label">Reference</span><span class="value">${ref}</span></div>
    </div>

    <div class="section">
      <div class="section-title">Items sold</div>
      <table class="items-table">
        <colgroup>
          <col class="w-item" /><col class="w-qty" /><col class="w-num" /><col class="w-num" />
        </colgroup>
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th class="text-right">Unit</th>
            <th class="text-right">Line total</th>
          </tr>
        </thead>
        <tbody>
          ${sellerRowsHtml || `<tr><td colspan="4" style="text-align:center;color:#71717a;padding:12px;">No line items</td></tr>`}
        </tbody>
      </table>
    </div>

    ${swapTableSection}

    <div class="totals">
      ${totalsSwap}
      ${discountRow}
      ${counterRow}
      <div class="total-final"><span>TOTAL DUE</span><span>${fc(total)}</span></div>
    </div>

    ${noteSection}

    <footer class="footer">
      <p style="margin:0 0 4px;">We appreciate your business.</p>
      <p style="margin:0;">Printed ${e(dateTimeStr)}</p>
    </footer>
  </div>
</body>
</html>`;
}
