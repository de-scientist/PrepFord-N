import {
  DevFixtureProvider,
  applySm2Rating,
  computeReadinessTier,
  selectNextSimulatedCatQuestion,
} from "./devFixtureProvider";
import {
  LiveBackendUnavailableProvider,
  LiveProviderUnavailableError,
} from "./liveGuardProvider";
import { LiveBackendProvider } from "./liveBackendProvider";
import type { FrontendDataProvider, ProviderCapabilities } from "./provider";
import type { NclexPathwayId, PathwaySlug } from "./types";

export {
  applySm2Rating,
  computeReadinessTier,
  selectNextSimulatedCatQuestion,
  LiveBackendUnavailableProvider,
  LiveProviderUnavailableError,
  LiveBackendProvider,
};

/**
 * Simulated fixture providers are strictly restricted to non-production environments.
 * Production builds cannot enable DevFixtureProvider via environment flags or fallbacks.
 */
export function isSimulatedModeAllowed(nodeEnv: string | undefined = process.env.NODE_ENV): boolean {
  return nodeEnv !== "production";
}

export function createDefaultFrontendDataProvider(
  nodeEnv: string | undefined = process.env.NODE_ENV
): FrontendDataProvider {
  return isSimulatedModeAllowed(nodeEnv)
    ? new DevFixtureProvider()
    : new LiveBackendUnavailableProvider();
}

let activeProvider: FrontendDataProvider =
  typeof window !== "undefined"
    ? new LiveBackendProvider()
    : createDefaultFrontendDataProvider();

/**
 * Application-layer data service facade.
 * Components import `getFrontendDataService()` instead of touching fixtures or HTTP directly.
 * In production, simulated providers are rejected and cannot become the active provider.
 */
export function getFrontendDataService(): FrontendDataProvider {
  return activeProvider;
}

export function getProviderCapabilities(): ProviderCapabilities {
  return activeProvider.capabilities;
}

export function setFrontendDataProvider(
  provider: FrontendDataProvider,
  nodeEnv: string | undefined = process.env.NODE_ENV
): void {
  if (!isSimulatedModeAllowed(nodeEnv) && provider.isSimulated) {
    throw new Error(
      "Security policy violation: Simulated DevFixtureProvider cannot be activated in production."
    );
  }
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
