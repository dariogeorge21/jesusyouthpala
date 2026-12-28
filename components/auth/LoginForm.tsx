"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Win10Spinner } from "@/components/admin/CmsLoadingIndicator";
import {
  getWorkspaceBasePath,
  isAdminWorkspacePath,
} from "@/lib/auth/workspaces";
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_SPRINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { prefersReducedMotion } = useMotionPrefs();
  const rawRedirect = searchParams.get("redirectTo") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [focusedField, setFocusedField] = useState<"email" | "password" | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_REGEX.test(trimmedEmail);
  const showEmailError =
    emailTouched && trimmedEmail.length > 0 && !isEmailValid;
  const showEmailValid = trimmedEmail.length > 0 && isEmailValid;

  const isPasswordValid = password.length >= 6;
  const showPasswordError =
    passwordTouched && password.length > 0 && !isPasswordValid;
  const showPasswordValid = password.length >= 6;

  const attemptLogin = async () => {
    setErrorMsg(null);
    setEmailTouched(true);
    setPasswordTouched(true);

    if (!isEmailValid || password.length === 0) {
      setShakeKey((k) => k + 1);
      setErrorMsg("Please enter a valid email address and password.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setShakeKey((k) => k + 1);
        setErrorMsg("Invalid email or password, or account not provisioned.");
        setLoading(false);
        return;
      }

      let destination =
        rawRedirect && isAdminWorkspacePath(rawRedirect) ? rawRedirect : "";

      if (!destination && authData.user) {
        const { data: profile } = await supabase
          .from("admin_profiles")
          .select("role, is_active")
          .eq("user_id", authData.user.id)
          .maybeSingle();

        if (!profile?.is_active) {
          destination = "/pending-access";
        } else if (profile.role === "super_admin") {
          destination = "/council";
        } else {
          const { data: memberships } = await supabase
            .from("admin_team_memberships")
            .select("teams:team_id ( slug )")
            .eq("user_id", authData.user.id)
            .limit(1);

          const row = memberships?.[0];
          const team = row
            ? Array.isArray(row.teams)
              ? row.teams[0]
              : row.teams
            : null;
          destination = team?.slug
            ? getWorkspaceBasePath(team.slug)
            : "/pending-access";
        }
      }

      router.push(destination || "/admin");
      router.refresh();
    } catch {
      setShakeKey((k) => k + 1);
      setErrorMsg("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await attemptLogin();
  };

  return (
    <motion.form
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
            <button
              type="button"
              onClick={() => void attemptLogin()}
              disabled={loading}
              className="cms-btn-press shrink-0 rounded-lg bg-error-ink text-white px-2.5 py-1 font-label text-[10px] uppercase cursor-pointer"
            >
              Retry
            </button>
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
            type="email"
            required
            disabled={loading}
            autoComplete="email"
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
                Min 6 characters
              </span>
            )
          )}
        </div>
        <div className="relative">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            required
            disabled={loading}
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
            onClick={() => setShowPassword((prev) => !prev)}
            className="cms-btn-press absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 font-label text-[10px] uppercase text-on-surface-muted hover:text-on-surface cursor-pointer"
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
              Password should be at least 6 characters.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        type="submit"
        disabled={loading}
        whileTap={
          prefersReducedMotion || loading
            ? undefined
            : { scale: 0.97, y: 1, transition: MOTION_SPRINGS.tap }
        }
        className={`cms-btn-press w-full h-12 rounded-xl bg-primary text-on-primary font-label text-label-md uppercase inline-flex items-center justify-center gap-2.5 hover:bg-on-secondary disabled:opacity-80 cursor-pointer ${
          loading ? "cms-btn-shimmer" : ""
        }`}
      >
        {loading ? (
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
  );
}
