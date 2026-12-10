/** Re-exported from the shared package so web and app use the same lists. */
import { COUNTRY_NAMES, IN_STATES } from '@rb-lab/shared';

export { IN_STATES };
export const countryNames = (): readonly string[] => COUNTRY_NAMES;
