
import { isPassportEligible } from "@/lib/passport/eligibility";
import type { BusinessDetails } from "@/types/business";
import cafesData from "../../public/data/cafes.json";
import { normalizeCity } from "@/lib/cities";

/**
 * Server-side readers over the raw cafes dataset, used by the per-cafe SEO
 * pages, the homepage metadata/JSON-LD and the sitemap. The dataset stores the
 * location as `city`, coordinates under `coordinates`, and mixes numeric/string
 * ids — these helpers normalise just what those consumers need and never depend
 * on the client-side `mapPlaceToCoffeeShop` (whose input is the parsed `Place`).
 */
export interface CafeMeta extends BusinessDetails {
  id: string;
  name: string;
  /** City — the human-readable location line, normalized for display/SEO. */
  location: string;
  /** Raw city string from the dataset. The reviews/ratings key is derived from
   *  this (generatePlaceId(name, rawCity)), so it must NOT be normalized. */
  rawCity: string;
  passportEligible: boolean;
  address: string | null;
  description: string;
  image: string;
  lat: number | null;
  lng: number | null;
  /** Map of english weekday -> "HH:MM-HH:MM", missing days are closed. */
  hours: Record<string, string> | null;
  brewMethods: string[];
  vibeTags: string[];
  instagram: string | null;
  website: string | null;
  /** ISO-ish date string from the dataset, used for sitemap lastModified. */
  lastModified: string | null;
  /** Roasts its own coffee on-site. */
  isRoaster: boolean;
  /** Online-only business, without public cafe opening hours. */
  isOnlineOnly?: boolean;
  /** Sells beans to take home. */
  sellsBeans: boolean;
  /** Matcha-focused place (raw `type` is explicitly "matcha"). */
  isMatcha: boolean;
  /** Google Maps place id (dataset `google_place_id`), when reconciled — used
   *  to link the cafe to its Google Maps / Knowledge Graph entity via sameAs. */
  googlePlaceId: string | null;
  /** Local phone number, "0X-XXXXXXX" / "05X-XXXXXXX", when known. */
  phone: string | null;
}

interface RawCafe extends BusinessDetails {
  // The dataset mixes numeric and string ids; compare as strings.
  id: string | number;
  name?: string;
  city?: string;
  address?: string;
  description?: string;
  heroImage?: string;
  coordinates?: { lat?: number; lng?: number };
  openingHours?: Record<string, string> | null;
  brewMethods?: string | string[];
  vibeTags?: string[];
  instagramHandle?: string;
  website?: string;
  _last_updated?: string;
  isRoaster?: boolean;
  isOnlineOnly?: boolean;
  sellsBeans?: boolean;
  type?: string;
  google_place_id?: string;
  phone?: string;
  /** Excluded from display everywhere — see ALL below. */
  hidden?: boolean;
  directPageOnly?: boolean;
}

/** Fallback preview image when a cafe has no hero set. */
const FALLBACK_IMAGE = "/images/ca_fe_logo.png";

/**
 * Hidden cafes are dropped once, here, rather than in each reader.
 *
 * `hidden` means "exclude from display" (src/types/place.ts), and this module
 * is the single source for every server-rendered surface: the per-cafe pages
 * and their generateStaticParams, the city and theme pages, the homepage
 * JSON-LD, the sitemap, and llms.txt. Filtering at the source means hiding a
 * cafe actually un-publishes it — previously it only vanished from the
 * interactive map and list while keeping a crawlable page and a sitemap entry.
 */
const ALL = (cafesData as unknown as RawCafe[]).filter((c) => !c.hidden);

const LISTED = ALL.filter((c) => !c.directPageOnly);

export function getListedCafes(): CafeMeta[] {
  return LISTED.map(normalise);
}

function normalise(rec: RawCafe): CafeMeta {
  const brewMethods = Array.isArray(rec.brewMethods)
    ? rec.brewMethods
    : (rec.brewMethods ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  return {
    id: String(rec.id),
    name: rec.name ?? "בית קפה",
    location: normalizeCity(rec.city),
    rawCity: rec.city ?? "",
    passportEligible: isPassportEligible(rec),
    address: rec.address ?? null,
    description: rec.description ?? "",
    image: rec.heroImage || FALLBACK_IMAGE,
    lat: rec.coordinates?.lat ?? null,
    lng: rec.coordinates?.lng ?? null,
    hours: rec.isOnlineOnly || (rec.visitMode && rec.visitMode !== "public")
      ? null : rec.openingHours ?? null,
    brewMethods,
    vibeTags: rec.vibeTags ?? [],
    instagram: rec.instagramHandle ?? null,
    website: rec.website ?? null,
    lastModified: rec._last_updated ?? null,
    isRoaster: rec.isRoaster ?? false,
    businessType: rec.businessType,
    visitMode: rec.visitMode,
    visitNote: rec.visitNote,
    shopUrl: rec.shopUrl,
    isOnlineOnly: rec.isOnlineOnly ?? false,
    sellsBeans: rec.sellsBeans ?? false,
    isMatcha: rec.type === "matcha",
    googlePlaceId: rec.google_place_id || null,
    phone: rec.phone || null,
  };
}

export function findCafeMeta(id: string): CafeMeta | null {
  const rec = ALL.find((c) => String(c.id) === id);
  return rec ? normalise(rec) : null;
}

/** All cafes, normalised — for the sitemap and the homepage ItemList. */
export function getAllCafes(): CafeMeta[] {
  return ALL.map(normalise);
}

/** Just the ids — for `generateStaticParams` on the per-cafe route. */
export function getAllCafeIds(): string[] {
  return ALL.map((c) => String(c.id));
}

/** Unique cities (normalized) with their cafe counts, busiest first — for the
 *  city pages. Variant spellings (e.g. the three Tel Aviv forms) collapse into
 *  one canonical entry. */
export function getAllCities(): { city: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of LISTED) {
    const city = normalizeCity(c.city);
    if (city) counts.set(city, (counts.get(city) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, "he"));
}

/** All cafes in a given (canonical) city, sorted by name. Matches on the
 *  normalized city so all variant spellings are included. */
export function getCafesByCity(city: string): CafeMeta[] {
  const canonical = normalizeCity(city);
  return LISTED.filter((c) => normalizeCity(c.city) === canonical)
    .map(normalise)
    .sort((a, b) => a.name.localeCompare(b.name, "he"));
}
