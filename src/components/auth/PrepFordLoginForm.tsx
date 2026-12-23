"use client";

import { useState, useCallback, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { login, LoginCredentials } from "@/lib/services/auth/loginService";
import { session } from "@/lib/services/auth/sessionService";
import { redirectToSocialProvider } from "@/lib/services/auth/socialService";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { DevAuthQuickPanel } from "@/components/auth/DevAuthQuickPanel";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import { EcgHeartbeatSkeleton } from "@/components/ui/ecg-skeleton";
import {
  resolvePostLoginDestination,
  resolveSafeReturnPath,
  validateEmail,
  validatePassword,
  type LoginPathwayChoice,
} from "@/lib/auth/authValidation";
import { resolveNclexPathway } from "@/lib/config/nclexProgramIdentity";

function LoginSearchParamsHandler({
  onRegistered,
  onSocialError,
  onReturnPath,
  onPathwayHint,
}: {
  onRegistered: (email: string, message: string) => void;
  onSocialError: (message: string) => void;
  onReturnPath: (path: string | null) => void;
  onPathwayHint: (pathway: LoginPathwayChoice) => void;
}) {
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get("registered") === "true";
  const registeredEmail = searchParams.get("email") ?? "";
  const pathwayParam = searchParams.get("pathway");
  const rawReturn =
    searchParams.get("next") ??
    searchParams.get("returnUrl") ??
    searchParams.get("redirect");

  useEffect(() => {
    if (!rawReturn || rawReturn.trim() === "/pages/entrance") {
      onReturnPath(null);
    } else {
      const safe = resolveSafeReturnPath(rawReturn, "");
      onReturnPath(safe || null);
    }
  }, [rawReturn, onReturnPath]);

  useEffect(() => {
    const fromParam = resolveNclexPathway(pathwayParam, "program");
    if (fromParam) {
      onPathwayHint(fromParam);
      return;
    }
    if (rawReturn?.includes("nclex-pn")) {
      onPathwayHint("NCLEX_PN");
    } else if (rawReturn?.includes("nclex-rn")) {
      onPathwayHint("NCLEX_RN");
    }
  }, [pathwayParam, rawReturn, onPathwayHint]);

  useEffect(() => {
    if (justRegistered && registeredEmail) {
      const decoded = decodeURIComponent(registeredEmail);
      onRegistered(
        decoded,
        `Account created successfully. You can now sign in with ${decoded}.`
      );
    }
  }, [justRegistered, registeredEmail, onRegistered]);

  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )socialError=([^;]*)/);
    if (match) {
      onSocialError(decodeURIComponent(match[1]));
      document.cookie = "socialError=; path=/; max-age=0";
    }
  }, [onSocialError]);

  return null;
}

export function PrepFordLoginForm({
  defaultPathway = "NCLEX_RN",
}: {
  defaultPathway?: LoginPathwayChoice;
}) {
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false,
  });

  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [selectedPathway, setSelectedPathway] = useState<LoginPathwayChoice>(defaultPathway);
  const [explicitReturnPath, setExplicitReturnPath] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const role = "Learner";
  const activeDashboardPath =
    selectedPathway === "NCLEX_PN" ? "/dashboards/nclex-pn" : "/dashboards/nclex-rn";

  const handleSocialClick = (
    provider: Parameters<typeof redirectToSocialProvider>[0]["provider"]
  ) => {
    redirectToSocialProvider({
      provider,
      context: "login",
      redirectPath: explicitReturnPath ?? activeDashboardPath,
    }).catch(() => {
      setError("Could not start social sign-in. Please try again.");
    });
  };

  const handleRegisteredRedirect = useCallback((email: string, message: string) => {
    setForm((prev) => ({ ...prev, email }));
    setSuccess(message);
  }, []);

  const handleSocialError = useCallback((message: string) => {
    setError(message);
  }, []);

  const handleReturnPath = useCallback((path: string | null) => {
    setExplicitReturnPath(path);
  }, []);

  const handlePathwayHint = useCallback((pathway: LoginPathwayChoice) => {
    setSelectedPathway(pathway);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (name === "email" || name === "password") {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  useEffect(() => {
    if (getFrontendDataService().isSimulated) {
      setIsAuthenticated(false);
      setCheckingSession(false);
      return;
    }
    let cancelled = false;
    const checkAuth = async () => {
      try {
        const data = await session.check();
        if (!cancelled) {
          setIsAuthenticated(Boolean(data.logged_in));
        }
      } catch {
        if (!cancelled) setIsAuthenticated(false);
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    };
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const emailCheck = validateEmail(form.email);
    const passwordCheck = validatePassword(form.password);
    if (!emailCheck.valid || !passwordCheck.valid) {
      setFieldErrors({
        email: emailCheck.error,
        password: passwordCheck.error,
      });
      return;
    }

    setIsLoading(true);
    try {
      const credentials: LoginCredentials = {
        email: form.email.trim(),
        password: form.password,
        pin: "",
        loginMethod: "password",
        LoginProvider: "email",
        loginProviderPayload: "Void",
        dashboardName: selectedPathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn",
        role,
        challenge: "learner.login.skew8lancasto",
        remember: form.remember,
      };

      const data = await login(credentials);

      if (data?.error) {
        setError(data.error);
        setSuccess("");
        return;
      }

      if (!data?.casto_line && !data?.casto_badge && !data?.redirect_url) {
        setError("Sign-in could not be verified. Please check your credentials and try again.");
        return;
      }

      const sessionData = await session.check().catch(() => null);
      const postLogin = resolvePostLoginDestination({
        selectedPathway,
        explicitReturnPath,
        sessionData,
      });

      if (!postLogin.allowed) {
        setError(
          postLogin.error ??
            "Your account is not authorized for the selected pathway."
        );
        setSuccess("");
        return;
      }

      const pathwayLabel = selectedPathway === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN";
      setSuccess(`Signed in to ${pathwayLabel}. Opening your dashboard…`);
      setError("");
      setTimeout(() => {
        window.location.assign(postLogin.destination);
      }, 450);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="login"
      title="Welcome back"
      subtitle="Sign in to continue your NCLEX-RN or NCLEX-PN preparation."
    >
      <Suspense fallback={null}>
        <LoginSearchParamsHandler
          onRegistered={handleRegisteredRedirect}
          onSocialError={handleSocialError}
          onReturnPath={handleReturnPath}
          onPathwayHint={handlePathwayHint}
        />
      </Suspense>

      {checkingSession ? (
        <EcgHeartbeatSkeleton label="Checking your clinical session…" />
      ) : isAuthenticated ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6 space-y-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                You are already signed in
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Continue directly to your programme selector or nursing dashboard.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Link
              href="/dashboards/nclex-rn"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3A63] transition"
            >
              NCLEX-RN Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboards/nclex-pn"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] transition"
            >
              NCLEX-PN Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Link
            href={explicitReturnPath ?? activeDashboardPath}
            className="block text-center text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white underline underline-offset-4"
          >
            Continue to {selectedPathway === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN"} Workspace
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Pathway Selection */}
          <fieldset className="space-y-2">
            <legend className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Select Your Nursing Pathway
            </legend>
            <div
              role="radiogroup"
              aria-label="Nursing pathway selection"
              className="grid grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={selectedPathway === "NCLEX_RN"}
                onClick={() => {
                  setSelectedPathway("NCLEX_RN");
                  setError("");
                }}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6265] ${
                  selectedPathway === "NCLEX_RN"
                    ? "border-[#0A6265] bg-[#F1F6F4] ring-1 ring-[#0A6265] dark:border-teal-500 dark:bg-teal-950/40"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#193B42] dark:text-white">
                    <Stethoscope className="h-4 w-4 text-[#0A6265] dark:text-teal-400" aria-hidden="true" />
                    NCLEX-RN
                  </span>
                  {selectedPathway === "NCLEX_RN" && (
                    <span className="h-2 w-2 rounded-full bg-[#0A6265]" aria-hidden="true" />
                  )}
                </div>
                <span className="mt-1 text-[11px] leading-tight text-slate-600 dark:text-slate-300">
                  Registered Nurse &bull; 6-Step CJMM
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selectedPathway === "NCLEX_PN"}
                onClick={() => {
                  setSelectedPathway("NCLEX_PN");
                  setError("");
                }}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C58B43] ${
                  selectedPathway === "NCLEX_PN"
                    ? "border-[#C58B43] bg-[#F5EDE2] ring-1 ring-[#C58B43] dark:border-amber-500 dark:bg-amber-950/30"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#193B42] dark:text-white">
                    <ShieldCheck className="h-4 w-4 text-[#C58B43] dark:text-amber-400" aria-hidden="true" />
                    NCLEX-PN
                  </span>
                  {selectedPathway === "NCLEX_PN" && (
                    <span className="h-2 w-2 rounded-full bg-[#C58B43]" aria-hidden="true" />
                  )}
                </div>
                <span className="mt-1 text-[11px] leading-tight text-slate-600 dark:text-slate-300">
                  Practical Nurse &bull; 4-Step Care
                </span>
              </button>
            </div>
          </fieldset>
          {/* Social Sign-In */}
          <button
            type="button"
            onClick={() => handleSocialClick("google")}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] transition cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FcGoogle className="text-lg" aria-hidden="true" />
            Continue with Google
          </button>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wider text-slate-400">
              or sign in with email
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          {/* Alerts */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              <span className="flex-1 leading-snug">{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="flex-1 leading-snug">{success}</span>
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                name="email"
                autoComplete="username"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] transition dark:bg-slate-900 dark:text-white ${
                  fieldErrors.email
                    ? "border-rose-400 focus:ring-rose-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {fieldErrors.email && (
                <p id="login-email-error" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Password
                </label>
                <Link
                  href="/auth/recovery/password"
                  className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] dark:text-teal-400"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  maxLength={64}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] transition dark:bg-slate-900 dark:text-white ${
                    fieldErrors.password
                      ? "border-rose-400 focus:ring-rose-500"
                      : "border-slate-300 dark:border-slate-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="login-password-error" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="remember"
                  name="remember"
                  checked={form.remember}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0F766E]"
                />
                Keep me signed in
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1B3A63] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer dark:bg-[#0F766E] dark:hover:bg-[#115E59]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>

            {isLoading && (
              <EcgHeartbeatSkeleton compact label="Verifying credentials securely…" />
            )}
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            New to PrepFord?{" "}
            <Link
              href="/auth/register"
              className="font-semibold text-[#0F766E] hover:text-[#115E59] dark:text-teal-400 underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>

          <DevAuthQuickPanel />
        </div>
      )}
    </AuthSplitLayout>
  );
}
