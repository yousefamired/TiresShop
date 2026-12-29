/**
 * Date helpers shared across Dashboard, Orders, Installments and the dashboard widgets.
 * Extracted from the copies previously inlined in those files.
 *
 * NOTE: purely presentational — no API contract here.
 */

export type DatePreset = "all" | "today" | "yesterday" | "week" | "month" | "custom";

export interface DateRange {
  startDate?: string;
  endDate?: string;
}

/**
 * Parse a backend date string. Tolerates ISO strings and the non-ISO
 * "YYYY-MM-DD HH:MM AM/PM" format the current backend sometimes returns.
 */
export const parseOrderDate = (dateStr?: string | null): Date => {
  if (!dateStr) return new Date(NaN);

  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d;

  const parts = dateStr.split(" ");
  if (parts.length >= 2) {
    const dateParts = parts[0].split("-");
    if (dateParts.length === 3) {
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1;
      const day = parseInt(dateParts[2], 10);

      const timeParts = parts[1].split(":");
      let hours = parseInt(timeParts[0], 10);
      const minutes = parseInt(timeParts[1], 10);

      if (parts[2] && parts[2].toUpperCase() === "PM" && hours < 12) {
        hours += 12;
      } else if (parts[2] && parts[2].toUpperCase() === "AM" && hours === 12) {
        hours = 0;
      }

      return new Date(year, month, day, hours, minutes);
    }
  }
  return d;
};

/** True when `dateStr` falls within the given preset (respecting a custom range). */
export const matchesDatePreset = (dateStr: string, preset: DatePreset, range?: DateRange): boolean => {
  if (preset === "all") return true;

  const orderDate = parseOrderDate(dateStr);
  if (isNaN(orderDate.getTime())) return false;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case "today":
      return orderDate >= startOfToday;
    case "yesterday": {
      const startOfYesterday = new Date(startOfToday);
      startOfYesterday.setDate(startOfYesterday.getDate() - 1);
      return orderDate >= startOfYesterday && orderDate < startOfToday;
    }
    case "week": {
      const sevenDaysAgo = new Date(startOfToday);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      return orderDate >= sevenDaysAgo;
    }
    case "month": {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return orderDate >= startOfMonth;
    }
    case "custom": {
      if (range?.startDate) {
        const start = new Date(range.startDate);
        start.setHours(0, 0, 0, 0);
        if (orderDate < start) return false;
      }
      if (range?.endDate) {
        const end = new Date(range.endDate);
        end.setHours(23, 59, 59, 999);
        if (orderDate > end) return false;
      }
      return true;
    }
    default:
      return true;
  }
};

const localeTag = (locale: string) => (locale === "ar" ? "ar-EG" : "en-GB");

/** e.g. "23 Jul 2026, 02:30 PM" — falls back to the raw string if unparseable. */
export const formatOrderDateTime = (dateStr?: string | null, locale = "en"): string => {
  if (!dateStr) return "—";
  const d = parseOrderDate(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString(localeTag(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** e.g. "23 Jul 2026" — falls back to the raw string if unparseable. */
export const formatOrderDate = (dateStr?: string | null, locale = "en"): string => {
  if (!dateStr) return "—";
  const d = parseOrderDate(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(localeTag(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};
