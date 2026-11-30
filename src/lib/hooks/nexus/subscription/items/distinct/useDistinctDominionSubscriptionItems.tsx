'use client';

import { useCallback, useEffect, useState } from "react";
import { dominionService } from "@/lib/services/nexus/dominion/dominionService";

export interface DominionItem {
  id: number;
  guidId: string;

  name: string;
  description?: string;

  target?: string;
  type?: string;
  code?: string;
  status?: string;

  segment?: string;
  fragment?: string;
  link?: string;

  ratings?: number;
  version?: string;
  tag?: string;

  level?: string;
  difficulty?: string;
  order?: string;
  cardNumber?: number;

  season?: string;
  module?: string;
  year?: number;

  resources?: string;
  prerequisites?: string;
  objectives?: string;
  instructions?: string;

  isFeatured?: boolean;
  language?: string;

  createdAt?: string;
  updatedAt?: string;

  // Pricing
  amount?: number;
  currency?: string;
  currencySymbol?: string;
  quantity?: number;
  exchangeRate?: number;
  planPrice?: number;
  priceDuration?: string | number | null;
  duration?: string | null;
  locale?: string;
  plan?: string | null;
  features?: string;

  // Parent info
  parentId?: number;
  parentGuidId?: string;
  parentTableName?: string;
  parentName?: string;

  // Terminal Cluster (resolved parent node)
  terminalClusterId?: string;
  terminalClusterName?: string;
  terminalClusterSegmentName?: string;

  // Style (from backend, drives card appearance)
  style?: {
    id?: number;
    guidId?: string;
    badgeName?: string;
    badgeBackground?: string;
    badgeColor?: string;
    badgeFontSize?: string;
    titleBackground?: string;
    titleColor?: string;
    titleFontSize?: string;
    descriptionColor?: string;
    descriptionFontSize?: string;
    bodyGradientDirection?: string;
    bodyGradientStart?: string;
    bodyGradientEnd?: string;
    bodyFontSize?: string;
    footerButtonBackground?: string;
    footerButtonColor?: string;
    footerButtonFontSize?: string;
    footerButtonText?: string;
    visibility?: boolean;
    metadata?: string;
  };
}

const INACTIVE_STATUSES = new Set([
  "inactive",
  "archived",
  "draft",
  "deleted",
  "retired",
  "unpublished",
  "disabled",
]);

export function isPublishedDominionItem(item: DominionItem): boolean {
  if (item.style?.visibility === false) {
    return false;
  }
  if (item.status && INACTIVE_STATUSES.has(item.status.trim().toLowerCase())) {
    return false;
  }
  return true;
}

export const useDistinctDominionSubscriptionItems = ({
  parentTableName,
  parentName,
  parentIdentifier,
  page = 1,
  perPage = 20,
  sortColumn = null,
  sortDirection = "asc",
}: {
  parentTableName: string;
  parentName?: string;
  parentIdentifier?: string;
  page?: number;
  perPage?: number;
  sortColumn?: keyof DominionItem | null;
  sortDirection?: "asc" | "desc";
}) => {
  const [subscriptionItems, setSubscriptionItems] = useState<DominionItem[]>([]);
  const [filteredSubscriptionItems, setFilteredSubscriptionItems] = useState<DominionItem[]>([]);
  const [subscriptionItemSearch, setSubscriptionItemSearch] = useState("");
  const [skewTotal, setSkewTotal] = useState<number>(0);
  const [skewTotalPages, setSkewTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const FETCH_TYPE = "DistinctFetch";

  const refetch = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const fetchSubscriptionItems = async () => {
      setIsLoading(true);
      setError(null);
      // Clear stale records immediately when parameters change so contradictory data is never shown
      setSubscriptionItems([]);
      setFilteredSubscriptionItems([]);

      try {
        const result = await dominionService<{
          items: DominionItem[];
          skewPage: number;
          skewPerPage: number;
          skewTotal: number;
          skewTotalPages: number;
          skewSearch?: string | null;
          skewSort?: string | null;
          skewColumnSort?: string | null;
        }>("SubscriptionItem", FETCH_TYPE, {
          parentTableName,
          ...(parentName ? { parentName } : {}),
          ...(parentIdentifier ? { identifier: parentIdentifier } : {}),
          dynamicPage: page,
          dynamicPerPage: perPage,
          dynamicSearch: subscriptionItemSearch || "",
          ...(sortColumn ? { dynamicSortColumn: sortColumn } : {}),
          dynamicSortDirection: sortDirection,
        });

        if (!active) return;

        if (result?.error) {
          throw new Error(result.error);
        }

        const rawItems = Array.isArray(result?.data?.items) ? result.data.items : [];
        const publishedItems = rawItems.filter(isPublishedDominionItem);
        const totalItems =
          typeof result?.data?.skewTotal === "number"
            ? publishedItems.length === rawItems.length
              ? result.data.skewTotal
              : publishedItems.length
            : publishedItems.length;
        const totalPages = result?.data?.skewTotalPages ?? 1;

        setSubscriptionItems(publishedItems);
        setFilteredSubscriptionItems(publishedItems);
        setSkewTotal(totalItems);
        setSkewTotalPages(totalPages);
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : "Unable to load subscription plans from backend.";
        console.error(
          "❌ [useDistinctDominionSubscriptionItems] Failed to fetch SubscriptionItems:",
          err
        );
        setError(message);
        setSubscriptionItems([]);
        setFilteredSubscriptionItems([]);
        setSkewTotal(0);
        setSkewTotalPages(1);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchSubscriptionItems();

    return () => {
      active = false;
    };
  }, [
    parentTableName,
    parentName,
    parentIdentifier,
    subscriptionItemSearch,
    page,
    perPage,
    sortColumn,
    sortDirection,
    reloadKey,
  ]);

  useEffect(() => {
    setFilteredSubscriptionItems(subscriptionItems);
  }, [subscriptionItems]);

  return {
    subscriptionItems,
    skewTotal,
    skewTotalPages,
    filteredSubscriptionItems,
    subscriptionItemSearch,
    setSubscriptionItemSearch,
    isLoading,
    error,
    refetch,
  };
};
