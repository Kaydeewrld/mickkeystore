const MONTH_NAME_TO_NUMBER: Record<string, string> = {
  January: "01",
  February: "02",
  March: "03",
  April: "04",
  May: "05",
  June: "06",
  July: "07",
  August: "08",
  September: "09",
  October: "10",
  November: "11",
  December: "12",
};

export function getMonthNumber(monthName: string): string {
  return MONTH_NAME_TO_NUMBER[monthName] || "01";
}

export const REPORT_WEEKS = [
  "All Weeks",
  "Week 1",
  "Week 2",
  "Week 3",
  "Week 4",
  "Week 5",
] as const;

export type ReportWeek = (typeof REPORT_WEEKS)[number];

export function getDateRangeFromYearMonthWeek(
  year: string,
  month: string,
  week: string = "All Weeks"
): { start: string; end: string } {
  const fullMonth = getDateRangeFromYearMonth(year, month);
  if (!week || week === "All Weeks") return fullMonth;

  const weekNum = parseInt(week.replace("Week ", ""), 10);
  if (!Number.isFinite(weekNum) || weekNum < 1) return fullMonth;

  const monthNum = getMonthNumber(month);
  const yearNum = parseInt(year, 10);
  const monthIndex = parseInt(monthNum, 10);
  const lastDay = new Date(yearNum, monthIndex, 0).getDate();
  const startDay = (weekNum - 1) * 7 + 1;

  if (startDay > lastDay) return fullMonth;

  const endDay = Math.min(weekNum * 7, lastDay);

  return {
    start: `${year}-${monthNum}-${String(startDay).padStart(2, "0")}`,
    end: `${year}-${monthNum}-${String(endDay).padStart(2, "0")}`,
  };
}

export function getReportDateRange(options: {
  year: string;
  month: string;
  week?: string;
  startDate?: string;
  endDate?: string;
}): { start: string; end: string } {
  const { year, month, week, startDate, endDate } = options;
  const monthRange = getDateRangeFromYearMonthWeek(year, month, week);

  return {
    start: startDate || monthRange.start,
    end: endDate || monthRange.end,
  };
}

export function getDateRangeFromYearMonth(
  year: string,
  month: string
): { start: string; end: string } {
  const monthNum = getMonthNumber(month);
  const yearNum = parseInt(year, 10);
  const monthIndex = parseInt(monthNum, 10);
  const lastDay = new Date(yearNum, monthIndex, 0).getDate();

  return {
    start: `${year}-${monthNum}-01`,
    end: `${year}-${monthNum}-${String(lastDay).padStart(2, "0")}`,
  };
}

export type FinancialPeriod = "week" | "month" | "quarter" | "year" | "custom";

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getPeriodLabel(
  period: "week" | "month" | "quarter" | "year"
): string {
  const labels: Record<typeof period, string> = {
    week: "This Week",
    month: "This Month",
    quarter: "This Quarter",
    year: "This Year",
  };
  return labels[period];
}

export function formatDateRangeLabel(start: string, end: string): string {
  try {
    const startDate = new Date(`${start}T00:00:00`);
    const endDate = new Date(`${end}T00:00:00`);
    const formatter = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return `${formatter.format(startDate)} – ${formatter.format(endDate)}`;
  } catch {
    return `${start} – ${end}`;
  }
}

export function getDateRangeFromPeriod(
  period: "week" | "month" | "quarter" | "year"
): { start: string; end: string } {
  const end = new Date();
  let start: Date;

  switch (period) {
    case "week":
      start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "quarter": {
      const quarter = Math.floor(end.getMonth() / 3);
      start = new Date(end.getFullYear(), quarter * 3, 1);
      break;
    }
    case "year":
      start = new Date(end.getFullYear(), 0, 1);
      break;
    case "month":
    default:
      start = new Date(end.getFullYear(), end.getMonth(), 1);
      break;
  }

  return {
    start: formatDate(start),
    end: formatDate(end),
  };
}

export function buildFinancialAnalyticsParams(options: {
  branch?: string;
  year?: string;
  month?: string;
  week?: string;
  period?: FinancialPeriod;
  startDate?: string;
  endDate?: string;
}): {
  branch?: string;
  period?: FinancialPeriod;
  start_date?: string;
  end_date?: string;
} {
  const { branch, year, month, week, period, startDate, endDate } = options;

  if (startDate && endDate) {
    return {
      branch,
      period: "custom",
      start_date: startDate,
      end_date: endDate,
    };
  }

  if (year && month) {
    const range = getDateRangeFromYearMonthWeek(year, month, week);
    return {
      branch,
      period: "custom",
      start_date: range.start,
      end_date: range.end,
    };
  }

  return {
    branch,
    period: period || "month",
  };
}
