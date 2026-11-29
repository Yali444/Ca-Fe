import { normalizeCity } from "@/lib/cities";
import type { PassportData } from "@/lib/passport/storage";
import type { Place } from "@/types/place";

export function getPassportStatistics(places: Place[], data: PassportData) {
  const available = places.filter((place) => place.passportEligible && place.datasetId);
  const byId = new Map(available.map((place) => [place.datasetId, place]));
  const cities = new Map<string, { city: string; visited: number; total: number }>();
  const unvisited: Place[] = [];
  let visited = 0;
  let roasters = 0;

  for (const place of available) {
    const city = normalizeCity(place.city);
    const group = cities.get(city) ?? { city, visited: 0, total: 0 };
    group.total += 1;
    if (place.datasetId && data.visits[place.datasetId]) {
      visited += 1;
      group.visited += 1;
      if (place.isRoaster || place.businessType === "roastery") roasters += 1;
    } else {
      unvisited.push(place);
    }
    if (city) cities.set(city, group);
  }

  return {
    visited,
    total: available.length,
    roasters,
    cityCount: [...cities.values()].filter((city) => city.visited > 0).length,
    cities: [...cities.values()].sort((a, b) => b.visited - a.visited || b.total - a.total || a.city.localeCompare(b.city, "he")),
    unvisited: unvisited.sort((a, b) => a.name.localeCompare(b.name, "he")),
    history: Object.values(data.visits).sort((a, b) => b.markedAt.localeCompare(a.markedAt))
      .map((visit) => ({ visit, place: byId.get(visit.cafeId) })),
  };
}
