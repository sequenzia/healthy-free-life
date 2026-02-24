/**
 * Utility functions for week-based date calculations.
 * Weeks are represented as Monday dates in YYYY-MM-DD format.
 */

/**
 * Get the Monday of the week containing the given date.
 */
export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Format a Date to YYYY-MM-DD string (local time).
 */
export function formatDateToString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Get the current week's Monday as YYYY-MM-DD.
 */
export function getCurrentWeekMonday(): string {
  return formatDateToString(getMondayOfWeek(new Date()));
}

/**
 * Navigate weeks: offset negative = past, positive = future.
 */
export function offsetWeek(weekOf: string, offset: number): string {
  const date = new Date(weekOf + "T00:00:00");
  date.setDate(date.getDate() + offset * 7);
  return formatDateToString(date);
}

/**
 * Check if a week_of date is in the future (past the current week).
 */
export function isFutureWeek(weekOf: string): boolean {
  const currentMonday = getCurrentWeekMonday();
  return weekOf > currentMonday;
}

/**
 * Format a week_of string for display: "Week of Mon DD, YYYY".
 */
export function formatWeekLabel(weekOf: string): string {
  const date = new Date(weekOf + "T00:00:00");
  return `Week of ${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}
