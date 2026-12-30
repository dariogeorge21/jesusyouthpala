"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Win10Spinner } from "@/components/admin/CmsLoadingIndicator";
import { CrossLoadingOverlay } from "@/components/auth/CrossLoadingOverlay";
import {
  getWorkspaceBasePath,
  getWorkspaceContextFromPathname,
  sanitizeAdminRedirectPath,
} from "@/lib/auth/workspaces";
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_SPRINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

// Non-backtracking RFC-compatible basic email format check
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 256;
const MAX_ATTEMPTS_BEFORE_COOLDOWN = 5;
const BASE_COOLDOWN_SECONDS = 30;
const MAX_COOLDOWN_SECONDS = 300;
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { prefersReducedMotion } = useMotionPrefs();
  const safeRedirect = sanitizeAdminRedirectPath(
    searchParams.get("redirectTo") || ""
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [focusedField, setFocusedField] = useState<"email" | "password" | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [authConfirmed, setAuthConfirmed] = useState(false);
  const [redirectLabel, setRedirectLabel] = useState("your workspace");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number>(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  useEffect(() => {
    if (lockoutUntil <= Date.now()) {
      setCooldownRemaining(0);
      return;
    }

    const update = () => {
      const remaining = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setCooldownRemaining(remaining);
    };
    update();
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, [lockoutUntil]);

  const isLockedOut = cooldownRemaining > 0;
  const trimmedEmail = email.trim().toLowerCase();
  const isEmailValid =
    trimmedEmail.length > 0 &&
    trimmedEmail.length <= MAX_EMAIL_LENGTH &&
    !CONTROL_CHAR_REGEX.test(trimmedEmail) &&
    EMAIL_REGEX.test(trimmedEmail);
  const showEmailError =
    emailTouched && trimmedEmail.length > 0 && !isEmailValid;
  const showEmailValid = trimmedEmail.length > 0 && isEmailValid;

  const isPasswordValid =
    password.length >= MIN_PASSWORD_LENGTH &&
    password.length <= MAX_PASSWORD_LENGTH;
  const showPasswordError =
    passwordTouched && password.length > 0 && !isPasswordValid;
  const showPasswordValid = isPasswordValid;

  const registerFailure = (message: string) => {
    setShakeKey((k) => k + 1);
    setErrorMsg(message);
    setShowPassword(false);
    setPassword("");
    setFailedAttempts((prev) => {
      const next = prev + 1;
      if (next >= MAX_ATTEMPTS_BEFORE_COOLDOWN) {
        const exponent = Math.min(next - MAX_ATTEMPTS_BEFORE_COOLDOWN, 4);
        const seconds = Math.min(
          MAX_COOLDOWN_SECONDS,
          BASE_COOLDOWN_SECONDS * Math.pow(2, exponent)
        );
        setLockoutUntil(Date.now() + seconds * 1000);
      }
      return next;
    });
  };

  const attemptLogin = async () => {
    if (loading) return;

    if (Date.now() < lockoutUntil) {
      setShakeKey((k) => k + 1);
      setErrorMsg(
        `Too many attempts. Please wait ${Math.max(
          1,
          Math.ceil((lockoutUntil - Date.now()) / 1000)
        )}s before trying again.`
      );
      return;
    }

    setErrorMsg(null);
    setEmailTouched(true);
    setPasswordTouched(true);

    if (!isEmailValid || !isPasswordValid) {
      setShakeKey((k) => k + 1);
      setErrorMsg("Please enter a valid email address and password.");
      return;
    }

    setLoading(true);
    setShowPassword(false);
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !authData.user) {
        // Generic message prevents account enumeration
        registerFailure("Invalid email or password.");
        setLoading(false);
        return;
      }

      setFailedAttempts(0);
      setLockoutUntil(0);
      setAuthConfirmed(true);
      setRedirectLabel("your workspace");

      // Verify profile and team membership before routing to any destination
      const { data: profile } = await supabase
        .from("admin_profiles")
        .select("role, is_active")
        .eq("user_id", authData.user.id)
        .maybeSingle();

      let destination = "/pending-access";

      if (profile?.is_active) {
        if (profile.role === "super_admin") {
          destination = safeRedirect || "/council";
        } else {
          const { data: memberships } = await supabase
            .from("admin_team_memberships")
            .select("teams:team_id ( slug )")
            .eq("user_id", authData.user.id);

          const allowedSlugs = new Set<string>();
          for (const row of memberships ?? []) {
            const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
            if (team?.slug) allowedSlugs.add(team.slug);
          }

          if (safeRedirect) {
            const targetCtx = getWorkspaceContextFromPathname(
              safeRedirect.split("?")[0]
            );
            if (
              targetCtx &&
              !targetCtx.isCouncil &&
              allowedSlugs.has(targetCtx.teamSlug)
            ) {
              destination = safeRedirect;
            }
          }

          if (destination === "/pending-access") {
            const firstSlug = allowedSlugs.values().next().value;
            if (firstSlug) {
              destination = getWorkspaceBasePath(firstSlug);
            }
          }
        }
      }

      // Final defense-in-depth redirect check
      const finalDestination =
        destination === "/pending-access"
          ? destination
          : sanitizeAdminRedirectPath(destination) || "/pending-access";

      const targetCtx = getWorkspaceContextFromPathname(
        finalDestination.split("?")[0]
      );
      const nextLabel =
        finalDestination === "/pending-access"
          ? "Pending Access"
          : targetCtx?.isCouncil
            ? "Zonal Council"
            : targetCtx?.label || "your workspace";
      setRedirectLabel(nextLabel);

      setPassword("");
      await new Promise((resolve) =>
        window.setTimeout(resolve, prefersReducedMotion ? 120 : 950)
      );
      router.replace(finalDestination);
      router.refresh();
    } catch {
      setAuthConfirmed(false);
      registerFailure("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await attemptLogin();
  };

  return (
    <>
      <CrossLoadingOverlay
        visible={authConfirmed}
        destinationLabel={redirectLabel}
      />
      <motion.form
      method="post"
      onSubmit={handleSubmit}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0 : MOTION_DURATIONS.fast,
        ease: MOTION_EASINGS.reveal,
      }}
      noValidate
      className="mt-8 space-y-5"
    >
      <AnimatePresence mode="wait">
        {errorMsg && (
          <motion.div
            key={`${errorMsg}-${shakeKey}`}
            role="alert"
            aria-live="assertive"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, x: [0, -3, 3, -2, 2, 0] }
            }
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: MOTION_DURATIONS.errorShake }}
            className="rounded-xl border border-red-800/35 bg-error-surface px-4 py-3 text-sm text-error-ink flex items-center justify-between gap-3"
          >
            <span>{errorMsg}</span>
            {!isLockedOut && failedAttempts < MAX_ATTEMPTS_BEFORE_COOLDOWN && (
              <button
                type="button"
                onClick={() => void attemptLogin()}
                disabled={loading || isLockedOut}
                className="cms-btn-press shrink-0 rounded-lg bg-error-ink text-white px-2.5 py-1 font-label text-[10px] uppercase cursor-pointer disabled:opacity-50"
              >
                Retry
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="login-email"
            className="block font-label text-label-xs uppercase text-on-surface-muted"
          >
            Email Address
          </label>
          {showEmailValid && (
            <span className="font-meta text-[11px] font-medium text-success-ink">
              Valid email ✓
            </span>
          )}
        </div>
        <div className="relative">
          <input
            id="login-email"
            name="email"
            type="email"
            required
            disabled={loading || isLockedOut}
            maxLength={MAX_EMAIL_LENGTH}
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={() => setFocusedField("email")}
            onBlur={() => {
              setFocusedField(null);
              if (email.length > 0) setEmailTouched(true);
            }}
            aria-invalid={showEmailError ? "true" : "false"}
            aria-describedby={showEmailError ? "login-email-error" : undefined}
            placeholder="team@jesusyouthpala.org"
            className={`w-full h-12 rounded-xl border px-4 font-body text-body-sm text-on-surface placeholder:text-on-surface-muted/50 focus:outline-none transition-colors disabled:opacity-65 ${
              showEmailError
                ? "border-red-700 bg-error-surface/40 focus:border-red-800"
                : showEmailValid
                  ? "border-emerald-700/60 bg-soft-white focus:border-emerald-800"
                  : focusedField === "email"
                    ? "border-primary bg-soft-white ring-4 ring-warm-sand"
                    : "border-primary/25 bg-soft-white/90"
            }`}
          />
        </div>
        <AnimatePresence>
          {showEmailError && (
            <motion.p
              id="login-email-error"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              className="mt-1.5 font-meta text-xs text-error-ink"
            >
              Please enter a valid email (e.g. name@jesusyouthpala.org).
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="login-password"
            className="block font-label text-label-xs uppercase text-on-surface-muted"
          >
            Password
          </label>
          {showPasswordValid ? (
            <span className="font-meta text-[11px] font-medium text-success-ink">
              Ready ✓
            </span>
          ) : (
            focusedField === "password" && (
              <span className="font-meta text-[11px] text-on-surface-muted">
                Min {MIN_PASSWORD_LENGTH} characters
              </span>
            )
          )}
        </div>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            disabled={loading || isLockedOut}
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setFocusedField("password")}
            onBlur={() => {
              setFocusedField(null);
              if (password.length > 0) setPasswordTouched(true);
            }}
            aria-invalid={showPasswordError ? "true" : "false"}
            aria-describedby={
              showPasswordError ? "login-password-error" : undefined
            }
            placeholder="••••••••"
            className={`w-full h-12 rounded-xl border pl-4 pr-16 font-body text-body-sm text-on-surface placeholder:text-on-surface-muted/50 focus:outline-none transition-colors disabled:opacity-65 ${
              showPasswordError
                ? "border-red-700 bg-error-surface/40 focus:border-red-800"
                : showPasswordValid
                  ? "border-emerald-700/60 bg-soft-white focus:border-emerald-800"
                  : focusedField === "password"
                    ? "border-primary bg-soft-white ring-4 ring-warm-sand"
                    : "border-primary/25 bg-soft-white/90"
            }`}
          />
          <button
            type="button"
            disabled={loading || isLockedOut}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((prev) => !prev)}
            className="cms-btn-press absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 font-label text-[10px] uppercase text-on-surface-muted hover:text-on-surface cursor-pointer disabled:opacity-50"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <AnimatePresence>
          {showPasswordError && (
            <motion.p
              id="login-password-error"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              className="mt-1.5 font-meta text-xs text-error-ink"
            >
              Password should be at least {MIN_PASSWORD_LENGTH} characters.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        type="submit"
        disabled={loading || isLockedOut}
        whileTap={
          prefersReducedMotion || loading || isLockedOut
            ? undefined
            : { scale: 0.97, y: 1, transition: MOTION_SPRINGS.tap }
        }
        className={`cms-btn-press w-full h-12 rounded-xl bg-primary text-on-primary font-label text-label-md uppercase inline-flex items-center justify-center gap-2.5 hover:bg-on-secondary disabled:opacity-80 cursor-pointer ${
          loading ? "cms-btn-shimmer" : ""
        }`}
      >
        {isLockedOut ? (
          <span>Wait {cooldownRemaining}s…</span>
        ) : loading ? (
          <>
            <Win10Spinner
              size="sm"
              className="text-on-primary"
              label="Signing in"
            />
            <span>Signing In…</span>
          </>
        ) : (
          "Sign In"
        )}
      </motion.button>
    </motion.form>
    </>
  );
}
