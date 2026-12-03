import {
  DevFixtureProvider,
  applySm2Rating,
  computeReadinessTier,
  selectNextSimulatedCatQuestion,
} from "./devFixtureProvider";
import type { FrontendDataProvider } from "./provider";
import type { NclexPathwayId, PathwaySlug } from "./types";

export { applySm2Rating, computeReadinessTier, selectNextSimulatedCatQuestion };

let activeProvider: FrontendDataProvider = new DevFixtureProvider();

/**
 * Application-layer data service facade.
 * Components import `getFrontendDataService()` instead of touching fixtures or HTTP directly.
 * Swapping to a future real backend requires only calling `setFrontendDataProvider(backendAdapter)`.
 */
export function getFrontendDataService(): FrontendDataProvider {
  return activeProvider;
}

export function setFrontendDataProvider(provider: FrontendDataProvider): void {
  activeProvider = provider;
}

export function pathwayFromSlug(slug: PathwaySlug): NclexPathwayId {
  return slug === "nclex-pn" ? "NCLEX_PN" : "NCLEX_RN";
}

export function slugFromPathway(pathway: NclexPathwayId): PathwaySlug {
  return pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";
}

export const DEV_PROMO_CODES: Record<string, { percentOff: number; label: string }> = {
  FUTURENURSE: { percentOff: 15, label: "15% Future Nurse Discount (Dev Preview)" },
  PREPFORD10: { percentOff: 10, label: "10% PrepFord Welcome Discount (Dev Preview)" },
  CLINICAL20: { percentOff: 20, label: "20% Clinical Cohort Discount (Dev Preview)" },
};
