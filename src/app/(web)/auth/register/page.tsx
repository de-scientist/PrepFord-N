"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import "react-phone-number-input/style.css";
import { CountryCode } from "libphonenumber-js";
import PhoneInput from "react-phone-number-input";
import { registerUser } from "@/lib/services/auth/registerService";
import { session } from "@/lib/services/auth/sessionService";
import { redirectToSocialProvider } from "@/lib/services/auth/socialService";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { DevAuthQuickPanel } from "@/components/auth/DevAuthQuickPanel";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import { EcgHeartbeatSkeleton } from "@/components/ui/ecg-skeleton";
import {
  validateEmail,
  validateFullName,
  validatePassword,
} from "@/lib/auth/authValidation";

const ROLE = "Learner";
const LOGIN_PATH = "/auth/login";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState<{
    username: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
    agree: boolean;
  }>({
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    agree: false,
  });

  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    agree?: string;
  }>({});

  const [passwordRequirements, setPasswordRequirements] = useState({
    length: false,
    uppercase: false,
    number: false,
    specialChar: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userCountry] = useState<CountryCode | undefined>("US");

  const handleSocialClick = (
    provider: Parameters<typeof redirectToSocialProvider>[0]["provider"]
  ) => {
    redirectToSocialProvider({ provider, context: "register" }).catch(() => {
      setError("Could not start social sign-up. Please try again.");
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));

    if (name === "password") {
      setPasswordRequirements({
        length: value.length >= 6,
        uppercase: /[A-Z]/.test(value),
        number: /\d/.test(value),
        specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(value),
      });
    }
  };

  const handlePhoneChange = (value: string | undefined) => {
    setForm((prev) => ({ ...prev, phone: value || "" }));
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
        if (!cancelled) setIsAuthenticated(Boolean(data.logged_in));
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

  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )socialError=([^;]*)/);
    if (match) {
      setError(decodeURIComponent(match[1]));
      document.cookie = "socialError=; path=/; max-age=0";
    }
  }, []);

  const generatePassword = () => {
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const digits = "0123456789";
    const specials = "!@#$%^&*()-_=+[]{}";
    const allChars = upper + lower + digits + specials;
    const arr = new Uint32Array(16);
    crypto.getRandomValues(arr);

    const chars = [
      upper[arr[0] % upper.length],
      lower[arr[1] % lower.length],
      digits[arr[2] % digits.length],
      specials[arr[3] % specials.length],
    ];
    for (let i = 4; i < 16; i++) {
      chars.push(allChars[arr[i] % allChars.length]);
    }
    const generated = chars.join("");
    setForm((prev) => ({
      ...prev,
      password: generated,
      confirmPassword: generated,
    }));
    setPasswordRequirements({
      length: true,
      uppercase: true,
      number: true,
      specialChar: true,
    });
    setFieldErrors((prev) => ({ ...prev, password: undefined, confirmPassword: undefined }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const nameCheck = validateFullName(form.username);
    const emailCheck = validateEmail(form.email);
    const passwordCheck = validatePassword(form.password);
    const confirmError =
      form.password !== form.confirmPassword ? "Passwords do not match." : undefined;
    const agreeError = !form.agree
      ? "Please accept the Terms of Service and Privacy Policy to continue."
      : undefined;

    if (!nameCheck.valid || !emailCheck.valid || !passwordCheck.valid || confirmError || agreeError) {
      setFieldErrors({
        username: nameCheck.error,
        email: emailCheck.error,
        password: passwordCheck.error,
        confirmPassword: confirmError,
        agree: agreeError,
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await registerUser({
        username: form.username.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        passwordConfirmation: form.confirmPassword,
        loginMethod: "password",
        agree: form.agree,
        role: ROLE,
        dashboardName: "web",
        provider: "email",
        providerPayload: "Void",
        challenge: "register-skew8@lancasto",
      });

      if (response.error) {
        setError(response.error);
        return;
      }

      setSuccess("Account created successfully. Redirecting to sign in…");
      router.push(
        `${LOGIN_PATH}?registered=true&email=${encodeURIComponent(form.email.trim())}`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete registration right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="register"
      title="Create your account"
      subtitle="Join PrepFord to access NCLEX-RN and NCLEX-PN practice exams, study guides, and flashcards."
    >
      {checkingSession ? (
        <EcgHeartbeatSkeleton label="Checking your clinical session…" />
      ) : isAuthenticated ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6 space-y-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                You already have an active session
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Choose your licensure pathway to continue studying.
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
        </div>
      ) : (
        <div className="space-y-5">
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
              or sign up with email
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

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

          <form onSubmit={handleRegister} noValidate className="space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="register-fullname"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Full name
              </label>
              <input
                id="register-fullname"
                type="text"
                name="username"
                autoComplete="name"
                required
                placeholder="e.g., Jordan Taylor"
                value={form.username}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.username)}
                aria-describedby={fieldErrors.username ? "register-fullname-error" : undefined}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] transition dark:bg-slate-900 dark:text-white ${
                  fieldErrors.username
                    ? "border-rose-400 focus:ring-rose-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {fieldErrors.username && (
                <p id="register-fullname-error" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.username}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] transition dark:bg-slate-900 dark:text-white ${
                  fieldErrors.email
                    ? "border-rose-400 focus:ring-rose-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {fieldErrors.email && (
                <p id="register-email-error" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="register-phone"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Phone number <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <PhoneInput
                id="register-phone"
                international
                defaultCountry={userCountry}
                value={form.phone}
                onChange={handlePhoneChange}
                name="phone"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus-within:ring-2 focus-within:ring-[#0F766E] transition dark:border-slate-700 dark:bg-slate-900 dark:text-white [&_.PhoneInputInput]:bg-transparent [&_.PhoneInputInput]:border-0 [&_.PhoneInputInput]:outline-none [&_.PhoneInputInput]:w-full [&_.PhoneInputCountrySelect]:text-slate-900"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="register-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-100 transition cursor-pointer dark:bg-teal-950/60 dark:text-teal-300"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Generate strong
                </button>
              </div>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  required
                  maxLength={64}
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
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
                <p id="register-password-error" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.password}
                </p>
              )}

              {form.password && (
                <ul className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <li className={passwordRequirements.length ? "text-emerald-600 dark:text-emerald-400 font-medium" : ""}>
                    {passwordRequirements.length ? "✓" : "•"} At least 6 characters
                  </li>
                  <li className={passwordRequirements.uppercase ? "text-emerald-600 dark:text-emerald-400 font-medium" : ""}>
                    {passwordRequirements.uppercase ? "✓" : "•"} Uppercase (recommended)
                  </li>
                  <li className={passwordRequirements.number ? "text-emerald-600 dark:text-emerald-400 font-medium" : ""}>
                    {passwordRequirements.number ? "✓" : "•"} Number (recommended)
                  </li>
                  <li className={passwordRequirements.specialChar ? "text-emerald-600 dark:text-emerald-400 font-medium" : ""}>
                    {passwordRequirements.specialChar ? "✓" : "•"} Symbol (recommended)
                  </li>
                </ul>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  maxLength={64}
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword ? "register-confirm-error" : undefined
                  }
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] transition dark:bg-slate-900 dark:text-white ${
                    fieldErrors.confirmPassword
                      ? "border-rose-400 focus:ring-rose-500"
                      : "border-slate-300 dark:border-slate-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="register-confirm-error" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Terms */}
            <div>
              <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  name="agree"
                  checked={form.agree}
                  onChange={handleChange}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0F766E]"
                />
                <span>
                  I agree to the{" "}
                  <Link
                    href="/pages/terms-of-service"
                    className="font-semibold text-[#0F766E] hover:underline"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/pages/privacy-policy"
                    className="font-semibold text-[#0F766E] hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {fieldErrors.agree && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.agree}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1B3A63] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer dark:bg-[#0F766E] dark:hover:bg-[#115E59]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Creating account…
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>

            {isLoading && (
              <EcgHeartbeatSkeleton compact label="Setting up your PrepFord account…" />
            )}
          </form>

          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400 pt-1">
            <span>
              Already have an account?{" "}
              <Link
                href="/auth/login"
                className="font-semibold text-[#0F766E] hover:text-[#115E59] dark:text-teal-400 underline underline-offset-4"
              >
                Sign in
              </Link>
            </span>
            <Link
              href="/auth/support"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Need help?
            </Link>
          </div>

          <DevAuthQuickPanel />
        </div>
      )}
    </AuthSplitLayout>
  );
}
