import type { AbstractPowerSyncDatabase } from "@powersync/common"

// Household-level settings shared by the web and mobile screens: storage
// locations and the currency prices are entered in.

// ---------------------------------------------------------------------------
// Locations

export type LocationRow = { id: string; name: string }
export const LOCATIONS_QUERY = "SELECT id, name FROM location ORDER BY lower(name)"

// Local SQLite doesn't enforce the server's case-insensitive unique name, so
// check here; otherwise a duplicate would save locally, then be rejected on
// upload and silently disappear.
async function nameProblem(db: AbstractPowerSyncDatabase, name: string, exceptId: string) {
  if (!name) return "Name is required."
  if (name.length > 100) return "Name must be 100 characters or fewer."
  const existing = await db.getOptional(
    "SELECT id FROM location WHERE lower(name) = lower(?) AND id != ?",
    [name, exceptId],
  )
  return existing ? `There's already a location called "${name}".` : null
}

// Returns a message to show the user, or null once saved.
export async function addLocation(
  db: AbstractPowerSyncDatabase,
  newId: () => string,
  rawName: string,
): Promise<string | null> {
  const name = rawName.trim()
  const id = newId()
  const problem = await nameProblem(db, name, id)
  if (problem) return problem
  const now = new Date().toISOString()
  await db.execute("INSERT INTO location (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)", [
    id,
    name,
    now,
    now,
  ])
  return null
}

export async function renameLocation(
  db: AbstractPowerSyncDatabase,
  id: string,
  rawName: string,
): Promise<string | null> {
  const name = rawName.trim()
  const problem = await nameProblem(db, name, id)
  if (problem) return problem
  await db.execute("UPDATE location SET name = ?, updated_at = ? WHERE id = ?", [
    name,
    new Date().toISOString(),
    id,
  ])
  return null
}

// Items in the location are left with no location. The server's FK does the
// same; clearing them locally too means the UI updates straight away, offline.
export async function deleteLocation(db: AbstractPowerSyncDatabase, id: string) {
  await db.writeTransaction(async (tx) => {
    await tx.execute(
      "UPDATE inventory SET location_id = NULL, updated_at = ? WHERE location_id = ?",
      [new Date().toISOString(), id],
    )
    await tx.execute("DELETE FROM location WHERE id = ?", [id])
  })
}

// ---------------------------------------------------------------------------
// Currency

export const HOUSEHOLD_QUERY = "SELECT id, currency FROM household LIMIT 1"
export type HouseholdRow = { id: string; currency: string | null }

// Best guess at a household's currency from the device's timezone, for the
// first time it's set. Covers the common zones; anything else falls back to the
// region in the device's locale, then USD. The user can always change it.
const ZONE_CURRENCY: Record<string, string> = {
  "Europe/London": "GBP",
  "Europe/Dublin": "EUR",
  "Europe/Zurich": "CHF",
  "Europe/Oslo": "NOK",
  "Europe/Stockholm": "SEK",
  "Europe/Copenhagen": "DKK",
  "Europe/Warsaw": "PLN",
  "Europe/Prague": "CZK",
  "Europe/Budapest": "HUF",
  "Europe/Bucharest": "RON",
  "Europe/Istanbul": "TRY",
  "Europe/Moscow": "RUB",
  "Europe/Kyiv": "UAH",
  "Europe/Kiev": "UAH",
  "Europe/Belgrade": "RSD",
  "Atlantic/Reykjavik": "ISK",
  "America/Mexico_City": "MXN",
  "America/Cancun": "MXN",
  "America/Monterrey": "MXN",
  "America/Tijuana": "MXN",
  "America/Sao_Paulo": "BRL",
  "America/Bogota": "COP",
  "America/Lima": "PEN",
  "America/Santiago": "CLP",
  "Asia/Tokyo": "JPY",
  "Asia/Seoul": "KRW",
  "Asia/Shanghai": "CNY",
  "Asia/Hong_Kong": "HKD",
  "Asia/Taipei": "TWD",
  "Asia/Singapore": "SGD",
  "Asia/Kolkata": "INR",
  "Asia/Calcutta": "INR",
  "Asia/Bangkok": "THB",
  "Asia/Jakarta": "IDR",
  "Asia/Manila": "PHP",
  "Asia/Kuala_Lumpur": "MYR",
  "Asia/Ho_Chi_Minh": "VND",
  "Asia/Saigon": "VND",
  "Asia/Dubai": "AED",
  "Asia/Riyadh": "SAR",
  "Asia/Jerusalem": "ILS",
  "Asia/Tel_Aviv": "ILS",
  "Asia/Karachi": "PKR",
  "Asia/Dhaka": "BDT",
  "Pacific/Auckland": "NZD",
  "Pacific/Honolulu": "USD",
  "Africa/Johannesburg": "ZAR",
  "Africa/Lagos": "NGN",
  "Africa/Nairobi": "KES",
  "Africa/Cairo": "EGP",
}

// Canadian zones all live under America/, alongside the US ones.
const CANADA_ZONES = new Set([
  "America/Toronto",
  "America/Montreal",
  "America/Vancouver",
  "America/Edmonton",
  "America/Calgary",
  "America/Winnipeg",
  "America/Regina",
  "America/Halifax",
  "America/St_Johns",
  "America/Moncton",
  "America/Whitehorse",
  "America/Yellowknife",
  "America/Iqaluit",
])

const REGION_CURRENCY: Record<string, string> = {
  US: "USD",
  CA: "CAD",
  GB: "GBP",
  AU: "AUD",
  NZ: "NZD",
  IN: "INR",
  JP: "JPY",
  CN: "CNY",
  MX: "MXN",
  BR: "BRL",
  CH: "CHF",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  PL: "PLN",
}

export function guessCurrency(timeZone?: string, locale?: string): string {
  if (timeZone) {
    if (CANADA_ZONES.has(timeZone)) return "CAD"
    const direct = ZONE_CURRENCY[timeZone]
    if (direct) return direct
    if (timeZone.startsWith("Australia/")) return "AUD"
    if (timeZone.startsWith("America/Argentina/")) return "ARS"
    if (timeZone.startsWith("Europe/")) return "EUR"
  }
  const region = locale?.split(/[-_]/)[1]?.toUpperCase()
  return (region && REGION_CURRENCY[region]) || "USD"
}

// Every code the guess can produce plus a few more, for the Settings picker.
export const CURRENCIES = [
  ...new Set([
    "AUD",
    "CAD",
    "EUR",
    "GBP",
    "USD",
    "ARS",
    ...Object.values(ZONE_CURRENCY),
    ...Object.values(REGION_CURRENCY),
  ]),
].sort()

export const setCurrency = (db: AbstractPowerSyncDatabase, householdId: string, code: string) =>
  db.execute("UPDATE household SET currency = ? WHERE id = ?", [code, householdId])

// Once the household row has synced, give it a currency if it has none yet.
// Safe to call on every start: it only writes when the currency is unset.
export async function ensureHouseholdCurrency(db: AbstractPowerSyncDatabase) {
  await db.waitForFirstSync()
  const household = await db.getOptional<HouseholdRow>(HOUSEHOLD_QUERY)
  if (!household || household.currency) return
  const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions()
  await setCurrency(db, household.id, guessCurrency(timeZone, locale))
}

// "$4.99" / "CA$4.99" in the user's locale; falls back to "CAD 4.99" where Intl
// doesn't know the currency.
export function formatPrice(raw: string | number, currency: string | null): string {
  const amount = Number(raw)
  if (!currency) return amount.toFixed(2)
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}
