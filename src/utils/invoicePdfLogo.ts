import type { jsPDF } from "jspdf";

let cachedLogoDataUrl: string | null | undefined;

/** Load /logo.png as a data URL for jsPDF (cached after first fetch). */
export async function fetchLogoDataUrl(): Promise<string | null> {
	if (cachedLogoDataUrl !== undefined) {
		return cachedLogoDataUrl;
	}

	try {
		const response = await fetch("/logo.png");
		if (!response.ok) {
			cachedLogoDataUrl = null;
			return null;
		}

		const blob = await response.blob();
		cachedLogoDataUrl = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onloadend = () => resolve(reader.result as string);
			reader.onerror = reject;
			reader.readAsDataURL(blob);
		});
		return cachedLogoDataUrl;
	} catch {
		cachedLogoDataUrl = null;
		return null;
	}
}

/** Draw centered MickkyStore logo at the top of an invoice PDF. Returns updated y position. */
export async function addMickkystoreLogoToPdf(
	doc: jsPDF,
	pageWidth: number,
	yPos: number,
): Promise<number> {
	const dataUrl = await fetchLogoDataUrl();
	if (!dataUrl) {
		return yPos;
	}

	const logoWidth = 52;
	const logoHeight = 18;
	doc.addImage(
		dataUrl,
		"PNG",
		(pageWidth - logoWidth) / 2,
		yPos,
		logoWidth,
		logoHeight,
	);
	return yPos + logoHeight + 8;
}
