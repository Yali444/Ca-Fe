export const PASSPORT_STORAGE_KEY = "ca-fe:passport:v1";
const MAX_BACKUP_BYTES = 1024 * 1024;
const MAX_VISITS = 5000;

export interface PassportVisit {
  cafeId: string;
  markedAt: string;
  name?: string;
}

export interface PassportData {
  version: 1;
  visits: Record<string, PassportVisit>;
}

export const emptyPassport: PassportData = { version: 1, visits: {} };

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isCafeId(value: string): boolean {
  return /^\d{1,16}$/.test(value);
}

export function parsePassport(raw: string): PassportData {
  if (new Blob([raw]).size > MAX_BACKUP_BYTES) throw new Error("Invalid backup size");
  const data: unknown = JSON.parse(raw);
  if (!isObject(data) || data.version !== 1 || !isObject(data.visits)) throw new Error("Invalid backup format");
  const entries = Object.entries(data.visits);
  if (entries.length > MAX_VISITS) throw new Error("Too many visits");
  const visits: PassportData["visits"] = {};
  for (const [id, value] of entries) {
    if (!isCafeId(id) || !isObject(value) || value.cafeId !== id) throw new Error("Invalid visit ID");
    const { markedAt, name } = value;
    if (typeof markedAt !== "string" || !Number.isFinite(Date.parse(markedAt))
      || new Date(markedAt).toISOString() !== markedAt) throw new Error("Invalid visit date");
    if (name !== undefined && (typeof name !== "string" || name.length > 160)) throw new Error("Invalid name");
    visits[id] = { cafeId: id, markedAt, ...(name ? { name } : {}) };
  }
  return { version: 1, visits };
}

export function mergePassports(current: PassportData, backup: PassportData): PassportData {
  const visits = { ...current.visits };
  for (const incoming of Object.values(backup.visits)) {
    const existing = visits[incoming.cafeId];
    if (!existing || incoming.markedAt < existing.markedAt) {
      visits[incoming.cafeId] = { ...incoming, name: incoming.name ?? existing?.name };
    } else if (!existing.name && incoming.name) {
      visits[incoming.cafeId] = { ...existing, name: incoming.name };
    }
  }
  return { version: 1, visits };
}
