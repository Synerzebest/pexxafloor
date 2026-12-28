"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowLeft, Check, CheckCircle2, CircleAlert, KeyRound, Link2Off, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import PasswordInput from "@/components/ui/PasswordInput";
import AuthShell, { AuthAlert, authInputClass } from "@/components/auth/AuthShell";

const MIN_LENGTH = 8;

/** Criteria shown under the field; only the length is required, the rest makes it stronger. */
function passwordChecks(password: string) {
  return [
    password.length >= MIN_LENGTH,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
}

/** 0 (too short) to 4 (excellent) */
function passwordScore(password: string) {
  if (password.length < MIN_LENGTH) return 0;
  const [, mixedCase, digit, special] = passwordChecks(password);
  const bonus = [mixedCase, digit, special, password.length >= 12].filter(Boolean).length;
  return Math.min(4, 1 + Math.floor((bonus * 3) / 4));
}

const SCORE_COLORS = ["bg-red-500", "bg-red-500", "bg-amber-500", "bg-lime-500", "bg-emerald-500"];
const SCORE_TEXT = ["text-red-600", "text-red-600", "text-amber-600", "text-lime-700", "text-emerald-700"];

export default function UpdatePasswordForm({
  locale,
  recoveryError = false,
}: {
  locale: string;
  recoveryError?: boolean;
}) {
  const t = useTranslations("PasswordRecovery");
  const router = useRouter();
  const shake = useAnimationControls();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capsLock, setCapsLock] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (recoveryError) {
      setHasSession(false);
      setCheckingSession(false);
      return;
    }

    supabase.auth.getUser().then(({ data, error: userError }) => {
      if (cancelled) return;
      setHasSession(!userError && Boolean(data.user));
      setAccountEmail(data.user?.email ?? null);
      setCheckingSession(false);
    });

    return () => {
      cancelled = true;
    };
  }, [recoveryError]);

  const checks = passwordChecks(password);
  const score = passwordScore(password);
  const strengthLabels = t.raw("strength") as string[];
  const ruleLabels = t.raw("rules") as string[];
  const matches = confirmation.length > 0 && confirmation === password;
  const mismatch = confirmation.length > 0 && !password.startsWith(confirmation) && confirmation !== password;

  const detectCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(event.getModifierState?.("CapsLock") === true);

  const fail = (message: string) => {
    setError(message);
    void shake.start({ x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.4 } });
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    if (password.length < MIN_LENGTH) return fail(t("passwordTooShort"));
    if (password !== confirmation) return fail(t("passwordMismatch"));

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      console.error("Password update failed:", updateError);
      setLoading(false);
      if (updateError.code === "same_password") return fail(t("samePassword"));
      if (updateError.code === "weak_password") return fail(t("weakPassword"));
      return fail(t("updateError"));
    }

    // Short confirmation, then back to the login with the "password updated" message
    setDone(true);
    await supabase.auth.signOut();
    setTimeout(() => {
      router.replace(`/${locale}/login?passwordUpdated=1`);
      router.refresh();
    }, 1400);
  }

  const invalid = !checkingSession && !hasSession;

  return (
    <AuthShell
      locale={locale}
      title={invalid ? t("invalidTitle") : done ? undefined : t("updateTitle")}
      subtitle={invalid || done ? undefined : t("updateDescription")}
      footer={
        done ? undefined : (
          <Link
            href={`/${locale}/login`}
            className="inline-flex items-center gap-1.5 font-semibold text-orange-600 transition hover:text-orange-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("backToLogin")}
          </Link>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {checkingSession ? (
          <motion.div key="checking" exit={{ opacity: 0 }} className="space-y-4" aria-busy="true">
            <div className="h-5 w-40 animate-pulse rounded bg-gray-100" />
            <div className="h-11 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-11 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-12 animate-pulse rounded-xl bg-orange-100" />
          </motion.div>
        ) : invalid ? (
          <motion.div
            key="invalid"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
              <Link2Off className="h-8 w-8" aria-hidden="true" />
            </div>
            <p className="mt-5 text-sm leading-6 text-gray-600">{t("invalidText")}</p>
            <ul className="mt-4 space-y-2 rounded-xl bg-gray-50 px-4 py-3 text-left text-sm text-gray-600">
              {(t.raw("invalidReasons") as string[]).map((reason) => (
                <li key={reason} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
            <Link
              href={`/${locale}/forgot-password`}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-700"
            >
              {t("requestAnotherLink")}
            </Link>
          </motion.div>
        ) : done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-6 text-center"
            role="status"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
              className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
            >
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </motion.div>
            <h2 className="mt-5 text-xl font-semibold text-gray-900">{t("successTitle")}</h2>
            <p className="mt-2 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("successText")}
            </p>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {accountEmail && (
              <p className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-sm text-gray-600">
                <KeyRound className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
                <span className="min-w-0 truncate">
                  {t.rich("forAccount", {
                    email: () => <span className="font-semibold text-gray-900">{accountEmail}</span>,
                  })}
                </span>
              </p>
            )}

            <motion.div animate={shake} className="space-y-5">
              <fieldset disabled={loading} className="space-y-5">
                {/* New password + strength */}
                <div className="space-y-2">
                  <label htmlFor="new-password" className="text-sm font-medium text-gray-700">
                    {t("newPassword")}
                  </label>
                  <PasswordInput
                    id="new-password"
                    required
                    minLength={MIN_LENGTH}
                    autoComplete="new-password"
                    autoFocus
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    onKeyDown={detectCapsLock}
                    onKeyUp={detectCapsLock}
                    onBlur={() => setCapsLock(false)}
                    className={authInputClass}
                  />

                  <div aria-live="polite">
                    <div className="flex items-center gap-3">
                      <div className="grid flex-1 grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((level) => (
                          <span
                            key={level}
                            className={`h-1.5 rounded-full transition-colors duration-300 ${
                              password && score >= level ? SCORE_COLORS[score] : password && level === 1 ? "bg-red-500" : "bg-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`w-20 text-right text-xs font-semibold ${password ? SCORE_TEXT[score] : "text-gray-400"}`}>
                        {password ? strengthLabels[score] : ""}
                      </span>
                    </div>
                    <ul className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                      {ruleLabels.map((rule, index) => (
                        <li
                          key={rule}
                          className={`flex items-center gap-1.5 text-xs transition-colors ${
                            checks[index] ? "text-emerald-700" : "text-gray-400"
                          }`}
                        >
                          {checks[index] ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <span className="grid h-3.5 w-3.5 place-items-center" aria-hidden="true">
                              <span className="h-1 w-1 rounded-full bg-current" />
                            </span>
                          )}
                          {rule}
                          {index === 0 && <span className="text-gray-400">*</span>}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {capsLock && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                      <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("capsLock")}
                    </p>
                  )}
                </div>

                {/* Confirmation with live match */}
                <div className="space-y-1.5">
                  <label htmlFor="confirm-password" className="text-sm font-medium text-gray-700">
                    {t("confirmPassword")}
                  </label>
                  <PasswordInput
                    id="confirm-password"
                    required
                    minLength={MIN_LENGTH}
                    autoComplete="new-password"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    onKeyDown={detectCapsLock}
                    onKeyUp={detectCapsLock}
                    className={`${authInputClass} ${
                      matches ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100" : mismatch ? "border-red-300" : ""
                    }`}
                  />
                  <div className="min-h-4 text-xs font-medium" aria-live="polite">
                    {matches ? (
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("passwordsMatch")}
                      </span>
                    ) : mismatch ? (
                      <span className="flex items-center gap-1.5 text-red-600">
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("passwordMismatch")}
                      </span>
                    ) : null}
                  </div>
                </div>
              </fieldset>

              {error && <AuthAlert tone="error">{error}</AuthAlert>}

              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-orange-600 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:cursor-wait"
              >
                {/* Light sweeping across the button while saving */}
                {loading && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    initial={{ left: "-35%" }}
                    animate={{ left: "105%" }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}
                {loading ? (
                  <Loader2 className="relative h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="relative h-4 w-4" aria-hidden="true" />
                )}
                <span className="relative">{loading ? t("updating") : t("updatePassword")}</span>
              </button>
            </motion.div>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
