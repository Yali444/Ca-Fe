import type { BusinessDetails } from "@/types/business";

type CatalogueEntry = BusinessDetails & {
  id: string | number;
  hidden?: boolean;
  directPageOnly?: boolean;
  isOnlineOnly?: boolean;
  roasteryOnly?: boolean;
  type?: string;
};

export function isPassportEligible(entry: CatalogueEntry): boolean {
  if (!/^\d+$/.test(String(entry.id))) return false;
  if (entry.hidden || entry.directPageOnly || entry.type === "workshops" || entry.businessType === "workshops") return false;
  if (entry.visitMode === "online" || entry.visitMode === "appointment" || entry.isOnlineOnly) return false;
  return !entry.roasteryOnly || entry.visitMode === "public";
}
