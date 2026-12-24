import type { Granularite } from "@/types/api/statistiques"

/**
 * Every instant on the overview belongs to a shop day, not to the browser's day.
 * An admin travelling with a laptop still on Paris time must read the same chart
 * as the counter in Douala, so the timezone is pinned rather than left to the
 * host — the backend stores `Timestamptz` and the spec buckets in Africa/Douala.
 */
export const FUSEAU_BOUTIQUE = "Africa/Douala"

const OPTIONS_SEAU: Record<Granularite, Intl.DateTimeFormatOptions> = {
  heure: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
  jour: { day: "numeric", month: "short" },
  mois: { month: "short" },
}

/** The x-axis tick for one chart bucket, named the way its granularity reads. */
export function formatLabelSeau(iso: string, granularite: Granularite, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: FUSEAU_BOUTIQUE, ...OPTIONS_SEAU[granularite] }).format(
    new Date(iso),
  )
}

/**
 * The year is deliberately absent: these rows are the latest orders, so it would
 * be the same value on every line and the time of day is what tells them apart.
 */
export function formatDateCourte(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: FUSEAU_BOUTIQUE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso))
}

/** The month and year a member joined, in shop time. */
export function formatMonthYear(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: FUSEAU_BOUTIQUE, month: "short", year: "numeric" }).format(
    new Date(iso),
  )
}

/** A full calendar day with its year, in shop time. */
export function formatDayMonthYear(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: FUSEAU_BOUTIQUE, dateStyle: "medium" }).format(new Date(iso))
}

/** A date-input value for an instant, using the shop's calendar rather than the browser's. */
export function shopDateInputValue(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU_BOUTIQUE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant)
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value
  const year = value("year")
  const month = value("month")
  const day = value("day")
  if (!year || !month || !day) throw new Error("Unable to format the shop calendar date")
  return `${year}-${month}-${day}`
}

/** The UTC instant corresponding to midnight at the start of a shop-calendar day. */
export function shopDayStartIso(day: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!match) return null
  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const date = Number(dayText)
  const utcMidnight = Date.UTC(year, month - 1, date)
  const candidate = new Date(utcMidnight)
  if (candidate.getUTCFullYear() !== year || candidate.getUTCMonth() + 1 !== month || candidate.getUTCDate() !== date) {
    return null
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU_BOUTIQUE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(candidate)
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === type)?.value)
  const localAsUtc = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  )
  if (!Number.isFinite(localAsUtc)) throw new Error("Unable to determine the shop timezone offset")
  return new Date(utcMidnight - (localAsUtc - utcMidnight)).toISOString()
}

/** Exclusive UTC end bound for an inclusive shop-calendar date. */
export function shopDayEndExclusiveIso(day: string): string | null {
  const start = shopDayStartIso(day)
  if (!start) return null
  const next = new Date(`${day}T00:00:00.000Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  return shopDayStartIso(next.toISOString().slice(0, 10))
}
