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
  return date.toISOString().split("T")[0];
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
  period?: FinancialPeriod;
  startDate?: string;
  endDate?: string;
}): {
  branch?: string;
  period?: FinancialPeriod;
  start_date?: string;
  end_date?: string;
} {
  const { branch, year, month, period, startDate, endDate } = options;

  if (startDate && endDate) {
    return {
      branch,
      period: "custom",
      start_date: startDate,
      end_date: endDate,
    };
  }

  if (year && month) {
    const range = getDateRangeFromYearMonth(year, month);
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
