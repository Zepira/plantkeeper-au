/* Pure domain types. No React Native, no Expo, no network. */

export type Category = 'vegetables' | 'herbs' | 'fruit' | 'flowers';
export type Sun = 'full' | 'partial';
export type Water = 'low' | 'moderate' | 'regular' | 'high';
export type Difficulty = 'easy' | 'moderate';

/** A named neighbour, with the reason in one short sentence. */
export interface Neighbour {
  id: string;
  why: string;
  /** research | practical | traditional (schema v2). Older records have none. */
  evidence?: 'research' | 'practical' | 'traditional';
}

/**
 * The engine's view of a plant (windows.ts, garden.ts). Since schema v2 it is derived from a PlantRecord by
 * toEnginePlant() in catalogue.ts; the full record lives in data/plants/<id>.json.
 *
 * One plant, described by rules rather than by month lists, so the same record works in Darwin and in Hobart.
 * Temperatures are monthly normals: mean = (mean min + mean max) / 2, max = mean daily maximum.
 */
export interface Plant {
  id: string;
  name: string;
  latin: string;
  family: string;
  category: Category;
  /** How it goes into the ground. 'seedling' plants can be raised in punnets first. */
  start: 'sow' | 'seedling' | 'either';
  /** Weeks in punnets before planting out, when raised as seedlings. */
  weeksInPunnets?: number;
  /** Days from sowing (or planting out, for seedlings) to the first pick. */
  days: number;
  /** Weeks of picking after the first pick. */
  pickWeeks: number;
  /** 30 cm squares one planting takes (the square-foot method, in metric). */
  squares: number;
  /** Plants per square, for small plants: radishes 16, carrots 16, lettuce 1. Shown, not used for layout. */
  perSquare?: number;
  heightCm: number;
  sun: Sun;
  water: Water;
  difficulty: Difficulty;
  /** Smallest pot across the top, cm. */
  minPotCm: number;
  /** Suits a windowsill box. */
  sill: boolean;
  temp: {
    /** Lowest monthly mean temperature to sow or plant out. */
    sowMin: number;
    /** Highest mean daily maximum while it grows; above this it bolts or stalls. */
    growMax: number;
    /** Killed or set back by frost. */
    frostTender: boolean;
    /** Highest mean daily minimum it tolerates: tomatoes stop setting fruit on hot, humid nights. */
    nightMax?: number;
    /** Fails in muggy weather (fungal disease, rot, bolting): kept out of the humid, wet part of the year. */
    humidTender?: boolean;
    /** Started only while the days are getting shorter (ADR 0010). */
    sowWhile?: 'days-shortening' | 'cooling';
  };
  care: string[];
  companions: Neighbour[];
  apart: Neighbour[];
  /** Has a person checked this record against published Australian sources? */
  verified: false | { by: string; on: string; sources: string[] };
  /** The plant's tile colour (schema v2 identity.colour). */
  colour?: string;
  /** A user's own plant (users/{uid}/plants), shown as "Your plant". */
  own?: boolean;
  /** Weeks between succession batches, when the record sets its own (succession.ts). */
  successionWeeks?: number;
  /** A variety of this catalogue plant (it borrows the parent's icon). */
  variantOf?: string;
  /**
   * Perennials, trees and vines: planted when they can establish (not when a whole crop fits), and only where they
   * survive the frosts and get enough chill (windows.ts).
   */
  perennial?: { frost: 'tender' | 'half-hardy' | 'hardy'; chillLow?: number };
}

/** Climate normals for one postcode, built by scripts/build-climate from SILO. Arrays are Jan..Dec. */
export interface Climate {
  postcode: string;
  place: string;
  state: string;
  lat: number;
  lon: number;
  /** Mean daily minimum and maximum, °C. */
  tmin: number[];
  tmax: number[];
  /** Mean number of days with a minimum at or below 2 °C (screen frost, as BOM's frost-potential maps use). */
  frostDays: number[];
  /** Mean monthly rainfall, mm. Empty when unknown. */
  rain: number[];
  /** Mean dew point, °C, from SILO vapour pressure. Missing for the stand-in stations. */
  dewpoint?: number[];
  /** Median day of year of the last spring frost and first autumn frost (1–366), or null where frost is rare. */
  lastFrost: number | null;
  firstFrost: number | null;
  /**
   * Median winter chill hours (hours ≤ 7.2 °C, May–August) estimated from SILO daily min/max with Linvill's hourly
   * model (scripts/chill.mjs). Undefined where not built (stand-in stations); null where it couldn't be worked out.
   */
  chillHours?: number | null;
  /** Median winter chill portions (Dynamic model, May–August) from the same hourly estimate; better in mild climates. */
  chillPortions?: number | null;
  /** Years of data the normals come from, e.g. "1995–2024". */
  period: string;
  /** Where the numbers came from, shown in the app. */
  source: string;
  /** True for the stand-in capital-city stations used until the postcode data is built. */
  demo?: boolean;
}

export type ZoneId = 'tropical' | 'subtropical' | 'arid' | 'temperate' | 'cool';

export type Stage = 'before' | 'punnets' | 'growing' | 'pick' | 'done';

export interface Cycle {
  /** Weeks from 1 January (0–52). May run past 52 into next year. */
  punnets: number | null;
  out: number;
  pickStart: number;
  pickEnd: number;
}

export type GardenKind = 'sill' | 'pots' | 'bed' | 'plot';
