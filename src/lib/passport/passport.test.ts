import { describe, expect, it } from "vitest";
import { getAllCafes } from "@/lib/cafe-lookup";
import type { Place } from "@/types/place";
import { isPassportEligible } from "./eligibility";
import { getPassportStatistics } from "./statistics";
import { mergePassports, parsePassport, type PassportData } from "./storage";

const earlier = "2026-11-21T09:00:00.000Z";
const later = "2026-11-29T12:00:00.000Z";
const visit = (cafeId: string, markedAt = later, name?: string) => ({ cafeId, markedAt, name });
const passport = (...entries: ReturnType<typeof visit>[]): PassportData => ({
  version: 1,
  visits: Object.fromEntries(entries.map((entry) => [entry.cafeId, entry])),
});

describe("passport eligibility", () => {
  it("includes walk-in cafes, matcha and public roasteries regardless of coordinates", () => {
    expect(isPassportEligible({ id: "42" })).toBe(true);
    expect(isPassportEligible({ id: "42", type: "matcha" })).toBe(true);
    expect(isPassportEligible({ id: "42", roasteryOnly: true, visitMode: "public" })).toBe(true);
  });

  it.each([
    { hidden: true }, { directPageOnly: true }, { isOnlineOnly: true }, { visitMode: "online" },
    { visitMode: "appointment" }, { type: "workshops" }, { businessType: "workshops" }, { roasteryOnly: true },
  ] as const)("excludes %o", (entry) => {
    expect(isPassportEligible({ id: 42, ...entry })).toBe(false);
  });

  it("excludes the appointment pickups, workshops and direct listing in the real catalogue", () => {
    const all = getAllCafes();
    expect(all.find((entry) => entry.id === "1")?.passportEligible).toBe(true);
    for (const id of ["19", "142", "143", "164"]) {
      expect(all.find((entry) => entry.id === id)?.passportEligible).toBe(false);
    }
  });
});

describe("portable visit records", () => {
  it("validates the version, key, date, and shape", () => {
    expect(parsePassport(JSON.stringify(passport(visit("1", later, "שם"))))).toEqual(passport(visit("1", later, "שם")));
    for (const bad of [
      { version: 2, visits: {} },
      { version: 1, visits: [] },
      { version: 1, visits: { 1: visit("2") } },
      passport(visit("__proto__")),
      passport(visit("1", "2026-02-31T09:00:00.000Z")),
      passport(visit("1", later, "x".repeat(161))),
    ]) expect(() => parsePassport(JSON.stringify(bad))).toThrow();
  });

  it("merges the earliest date, retains names and preserves removed IDs", () => {
    const current = passport(visit("1", later, "Cafe"));
    const backup = passport(visit("1", earlier), visit("9999"));
    expect(mergePassports(current, backup)).toEqual(passport(visit("1", earlier, "Cafe"), visit("9999")));
    expect(current.visits["1"].markedAt).toBe(later);
  });
});

describe("passport statistics", () => {
  it("uses current eligibility and names but retains visits to removed places", () => {
    const places = [
      { datasetId: "1", name: "Renamed", city: "תל אביב-יפו", passportEligible: true, isRoaster: true },
      { datasetId: "2", name: "Branch", city: "תל אביב", passportEligible: true },
      { datasetId: "19", name: "Pickup", city: "ירושלים", passportEligible: false },
    ] as Place[];
    const stats = getPassportStatistics(places, passport(visit("1", earlier, "Old name"), visit("19"), visit("9999")));
    expect(stats).toMatchObject({ total: 2, visited: 1, cityCount: 1, roasters: 1,
      cities: [{ city: "תל אביב", total: 2, visited: 1 }], unvisited: [{ datasetId: "2" }] });
    expect(stats.history.map(({ place }) => place?.name)).toEqual([undefined, undefined, "Renamed"]);
  });
});
