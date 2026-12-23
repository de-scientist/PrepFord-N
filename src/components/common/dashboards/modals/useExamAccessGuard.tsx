"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import { useRelativeStrataPrograms } from "@/lib/hooks/nexus/strata/learning/programs/relative/useRelativeStrataPrograms";
import {
  useDiscreteDominionSubscriptionPackages,
  DiscreteSubscriptionPackage,
} from "@/lib/hooks/nexus/subscription/packages/dicreate/useDiscreteDominionSubscriptionPackages";
import { ReminderModal } from "@/components/common/dashboards/modals/AccessReminderModals";
import {
  normalizeLearnerKey,
  readClientFreeAllowance,
  type FreeAccessPathway,
} from "@/lib/learner/freeAccessEntitlement";

type PkgWithCluster = DiscreteSubscriptionPackage & {
  terminalClusterTableName?: string;
  terminalClusterGuidId?: string;
};

type Reason = null | "login" | "verify" | "subscribe";

const isPaidValue = (v: string | null | undefined) => v === "Paid" || v === "Yes";

export function useExamAccessGuard(slug: string, panelName: string) {
  const pathname = usePathname();
  const segment = slug.toUpperCase().replace(/-/g, "_");
  const pathway: FreeAccessPathway = segment === "NCLEX_PN" ? "NCLEX_PN" : "NCLEX_RN";
  const badge = segment.replace(/_/g, " ");
  const loginHref = `/auth/login?next=${encodeURIComponent(pathname || `/dashboards/${slug}`)}&pathway=${pathway}`;
  const verifyHref = "/auth/verify-email";
  const packagesHref = `/dashboards/${slug}/vista/subscriptions/items`;

  const { user, loading } = useCurrentSystemUser();
  const { programs } = useRelativeStrataPrograms();
  const {
    filteredSubscriptionPackages,
    loading: subscriptionLoading,
    error: subscriptionError,
  } = useDiscreteDominionSubscriptionPackages({
    page: 1,
    perPage: 100,
    sortColumn: null,
    sortDirection: "asc",
    enabled: !loading && Boolean(user),
  });

  const [reason, setReason] = useState<Reason>(null);

  const isEmailVerified = useMemo(() => {
    const u = user as unknown as {
      emailVerified?: boolean;
      isEmailVerified?: boolean;
      emailVerifiedAt?: string | null;
    } | null;
    if (!u) return false;
    if (u.emailVerified !== undefined) return !!u.emailVerified;
    if (u.isEmailVerified !== undefined) return !!u.isEmailVerified;
    if (u.emailVerifiedAt !== undefined) return !!u.emailVerifiedAt;
    return true;
  }, [user]);

  const isActiveUserSub = useCallback(
    (s: {
      subscriptionStatus?: string;
      subscriptionHasPaid?: string;
      validFrom?: string;
      validUntil?: string | null;
      userId?: number | string;
      userGuidId?: string;
    }) => {
      if (s.subscriptionStatus !== "Active") return false;
      if (s.subscriptionHasPaid !== undefined && !isPaidValue(s.subscriptionHasPaid)) {
        return false;
      }
      const now = new Date();
      if (s.validFrom && new Date(s.validFrom) > now) return false;
      if (s.validUntil && new Date(s.validUntil) < now) return false;
      const u = user as unknown as { id?: number | string; guidId?: string } | null;
      if (s.userId !== undefined && u?.id !== undefined && String(s.userId) !== String(u.id)) {
        return false;
      }
      if (s.userGuidId && u?.guidId && s.userGuidId.toLowerCase() !== u.guidId.toLowerCase()) {
        return false;
      }
      return true;
    },
    [user]
  );

  const learnerKey = useMemo(
    () => normalizeLearnerKey(user as { guidId?: string | null; id?: number | string | null } | null),
    [user]
  );

  const freeAllowance = useMemo(
    () => readClientFreeAllowance(pathway, learnerKey),
    [pathway, learnerKey]
  );

  const hasActiveSubscription = useMemo(() => {
    const ids = new Set(programs.filter((p) => p.segment === segment).map((p) => p.guidId));
    return filteredSubscriptionPackages.some((pkg) => {
      const p = pkg as PkgWithCluster;
      return (
        p.terminalClusterTableName === "strata_programs" &&
        !!p.terminalClusterGuidId &&
        ids.has(p.terminalClusterGuidId) &&
        !!p.userSubscriptions?.some((s) => isActiveUserSub(s as { subscriptionStatus?: string; userId?: number | string; userGuidId?: string }))
      );
    });
  }, [filteredSubscriptionPackages, programs, segment, isActiveUserSub]);

  const otherSubscriptions = useMemo(() => {
    const out: { name: string; href: string }[] = [];
    const seen = new Set<string>();
    filteredSubscriptionPackages.forEach((pkg) => {
      const p = pkg as PkgWithCluster;
      if (p.terminalClusterTableName !== "strata_programs" || !p.terminalClusterGuidId) return;
      if (!p.userSubscriptions?.some((s) => isActiveUserSub(s as { subscriptionStatus?: string; userId?: number | string; userGuidId?: string }))) return;
      const program = programs.find((x) => x.guidId === p.terminalClusterGuidId);
      if (!program || program.segment === segment) return;
      if (program.segment !== "NCLEX_RN" && program.segment !== "NCLEX_PN") return;
      const otherSlug = program.segment.toLowerCase().replace(/_/g, "-");
      if (seen.has(otherSlug)) return;
      seen.add(otherSlug);
      out.push({ name: program.name ?? otherSlug, href: `/dashboards/${otherSlug}` });
    });
    return out;
  }, [filteredSubscriptionPackages, programs, segment, isActiveUserSub]);

  const close = useCallback(() => setReason(null), []);

  /** Runs all checks. Calls onPass only if everything is valid. */
  const guard = useCallback(
    (needsSubscription: boolean, onPass: () => void) => {
      if (loading || subscriptionLoading) return;
      if (!user) return setReason("login");
      if (!isEmailVerified) return setReason("verify");
      if (needsSubscription && !hasActiveSubscription) {
        const latestAllowance = readClientFreeAllowance(pathway, learnerKey);
        if (!latestAllowance.exhausted && latestAllowance.remaining > 0) {
          onPass();
          return;
        }
        return setReason("subscribe");
      }
      onPass();
    },
    [loading, subscriptionLoading, user, isEmailVerified, hasActiveSubscription, pathway, learnerKey]
  );

  let modal: React.ReactNode = null;

  if (reason === "login") {
    modal = (
      <ReminderModal
        isOpen
        onClose={close}
        step={1}
        icon="🔐"
        tone="blue"
        badge={badge}
        title={`Log in to Start ${panelName} Exams`}
        description="You need an account to take exams, track your progress and keep your results."
        points={["Track your progress", "Save your exam results", "Unlock your subscription"]}
        primaryLabel="Log In Now"
        primaryHref={loginHref}
        secondaryLabel="Not Now"
        onPrimary={close}
      />
    );
  } else if (reason === "verify") {
    modal = (
      <ReminderModal
        isOpen
        onClose={close}
        step={2}
        icon="✉️"
        tone="amber"
        badge={badge}
        title="Verify your email to continue"
        description="Confirm your email to protect your account and start exams."
        points={["Check your inbox and spam folder", "Click the verification link", "Come back and start your exam"]}
        primaryLabel="Verify My Email"
        primaryHref={verifyHref}
        secondaryLabel="Not Now"
        onPrimary={close}
      />
    );
  } else if (reason === "subscribe") {
    const first = otherSubscriptions[0];
    modal = first ? (
      <ReminderModal
        isOpen
        onClose={close}
        step={3}
        icon="🧭"
        tone="violet"
        badge={badge}
        title={`You're Subscribed To ${first.name}`}
        description={`Your active plan doesn't include ${panelName}. Continue to your subscribed dashboard, or add ${panelName} with one of our easy plans.`}
        points={otherSubscriptions.map((s) => `✓ Subscribed: ${s.name}`)}
        primaryLabel={`Take me to ${first.name}`}
        primaryHref={first.href}
        tertiaryLabel={`🚀 Open our easy plans for ${panelName}`}
        tertiaryHref={packagesHref}
        secondaryLabel={`Stay in ${panelName}`}
        onPrimary={close}
      />
    ) : (
      <ReminderModal
        isOpen
        onClose={close}
        step={3}
        icon="⭐"
        tone="emerald"
        badge={badge}
        title={`Unlock full access to ${panelName}`}
        description={
          freeAllowance.exhausted
            ? `You have used all 10 free questions for ${badge}. Subscribe to continue taking ${panelName} exams.`
            : "You need an active subscription to start this exam."
        }
        points={["Full exam library", "Detailed explanations", "Progress tracking"]}
        primaryLabel="View Subscription Packages"
        primaryHref={packagesHref}
        secondaryLabel="Not Now"
        onPrimary={close}
      />
    );
  }

  return {
    guard,
    modal,
    hasActiveSubscription,
    subscriptionLoading,
    subscriptionError,
    freeAllowance,
  };
}