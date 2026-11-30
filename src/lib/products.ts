export interface Product {
  id: string;
  guidId?: string;
  slug?: string;
  name: string;
  description: string;
  audience?: string;
  pathway: "RN" | "PN";
  planType: "starter" | "pro" | "premium" | "readiness" | "subscription";
  price: number;
  originalPrice?: number;
  currency: string;
  billingInterval: "month" | "quarter" | "one-time" | "custom";
  durationLabel?: string;
  features: string[];
  popular?: boolean;
  bgColour?: string;
  accentColour?: string;
  textColour?: string;
  badgeText?: string;
  displayOrder?: number;
  isActive?: boolean;
  entitlements?: ("rn" | "pn")[];
}

/**
 * Frontend static subscription catalogues are strictly prohibited.
 * All subscription items must be fetched from `/api/nexus/dominion/subscription/item`
 * via `useDistinctDominionSubscriptionItems`.
 */
export const PRODUCTS: Product[] = [];

let dynamicProductsCache: Product[] = [];

export function registerDynamicProducts(products: Product[]): void {
  dynamicProductsCache = Array.isArray(products) ? products : [];
}

export function getAllProducts(): Product[] {
  return dynamicProductsCache.filter((p) => p.isActive !== false);
}

export function getProductById(id: string): Product | undefined {
  if (!id) return undefined;
  const normalizedId = id.trim().toLowerCase();
  return dynamicProductsCache.find(
    (p) =>
      p.id.toLowerCase() === normalizedId ||
      (p.guidId && p.guidId.toLowerCase() === normalizedId) ||
      (p.slug && p.slug.toLowerCase() === normalizedId)
  );
}
