import json from './generalCare.json';
import type { GeneralCare } from '../domain/schema';

/** General care by kind of plant (data/general-care, built by `npm run plants:build`; ADR 0017). */
export const GENERAL_CARE = json as unknown as GeneralCare[];
