"use client";

import React from "react";

/**
 * Preserves the DashboardPreloader wrapper contract while rendering children
 * immediately on SSR and initial hydration so preloaded route stylesheets
 * are applied without delay and no FOUC or preload-unused warnings occur.
 */
export default function DashboardPreloader({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
