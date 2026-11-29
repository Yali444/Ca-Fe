
import type { BusinessDetails } from "@/types/business";
import type { OpeningHours } from "./place";

export type Review = {
  id: string;
  author: string;
  rating: number;
  text: string;
  source?: string | null;
  date?: string | null;
};

export type Roastery = BusinessDetails & {
  id: string;
  /** Raw numeric id from cafes.json — the key /cafe/<id> is prerendered under. */
  datasetId?: string;
  passportEligible?: boolean;
  name: string;
  city: string | null;
  address: string | null;
  openingHours: string | OpeningHours | null;
  description: string;
  brewMethods: string[];
  vibeTags: string[];
  instagramHandle?: string | null;
  website?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  heroImage?: string | null;
  reviews?: Review[];
  isRoaster?: boolean;
  sellsBeans?: boolean;
  roasteryOnly?: boolean;
  isOnlineOnly?: boolean;
  type?: 'coffee' | 'matcha' | 'workshops';
};

export type QuickFilterKey = "all" | "filter" | "espresso" | "no-matcha" | "online-only" | "workshops";
