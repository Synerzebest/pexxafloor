"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowLeft, Loader2, Mail, MailCheck, RotateCw, Send } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import AuthShell, { AuthAlert, authInputClass } from "@/components/auth/AuthShell";

const LAST_EMAIL_KEY = "pexx:last-login-email";
const RESEND_DELAY_S = 60; // Supabase refuses a new recovery email for the same address within ~60 s

export default function ForgotPasswordForm({
  locale,
  initialEmail = "",
}: {
  locale: string;
  /** Address already typed on the login page (?email=) */
  initialEmail?: string;
}) {
  const t = useTranslations("PasswordRecovery");
  const shake = useAnimationControls();
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);

  // Otherwise, the last address used to log in on this device
  useEffect(() => {
    if (initialEmail) return;
    const saved = localStorage.getItem(LAST_EMAIL_KEY);
    if (saved) setEmail((current) => current || saved);
  }, [initialEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendLink(address: string) {
    setLoading(true);
    setError(null);

    const callbackUrl = new URL("/auth/recovery", window.location.origin);
    callbackUrl.searchParams.set("locale", locale);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: callbackUrl.toString(),
    });

    setLoading(false);

    if (resetError) {
      console.error("Password reset request failed:", resetError);
      setError(resetError.status === 429 ? t("rateLimited") : t("requestError"));
      void shake.start({ x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.4 } });
      return false;
    }

    // Generic confirmation: never reveals whether an account exists for this address
    setSentTo(address);
    setCooldown(RESEND_DELAY_S);
    return true;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address || loading) return;
    setResent(false);
    await sendLink(address);
  }

  async function resend() {
    if (!sentTo || loading || cooldown > 0) return;
    setResent(false);
    if (await sendLink(sentTo)) setResent(true);
  }

  const steps = t.raw("steps") as string[];

  return (
    <AuthShell
      locale={locale}
      title={sentTo ? t("sentTitle") : t("requestTitle")}
      subtitle={sentTo ? undefined : t("requestDescription")}
      footer={
        <Link
          href={`/${locale}/login`}
          className="inline-flex items-center gap-1.5 font-semibold text-orange-600 transition hover:text-orange-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToLogin")}
        </Link>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {sentTo ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.05 }}
              className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
            >
              <MailCheck className="h-8 w-8" aria-hidden="true" />
            </motion.div>

            <p className="mt-5 text-sm leading-6 text-gray-600">
              {t.rich("sentText", {
                email: () => <span className="break-all font-semibold text-gray-900">{sentTo}</span>,
              })}
            </p>

            <ul className="mt-5 space-y-2 rounded-xl bg-gray-50 px-4 py-3 text-left text-sm text-gray-600">
              {(t.raw("sentTips") as string[]).map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <div aria-live="polite" className="mt-4 min-h-5 text-sm">
              {error ? (
                <span className="text-red-600">{error}</span>
              ) : resent ? (
                <span className="text-emerald-700">{t("resent")}</span>
              ) : null}
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={resend}
                disabled={loading || cooldown > 0}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="tabular-nums">
                  {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setError(null);
                  setResent(false);
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
              >
                {t("changeEmail")}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <motion.div animate={shake} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="recovery-email" className="text-sm font-medium text-gray-700">
                  {t("email")}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="recovery-email"
                    type="email"
                    required
                    autoComplete="email"
                    autoFocus
                    placeholder="email@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={loading}
                    className={`${authInputClass} pl-11 pr-4 disabled:opacity-70`}
                  />
                </div>
              </div>

              {error && <AuthAlert tone="error">{error}</AuthAlert>}

              <button
                type="submit"
                disabled={loading || !email.trim()}
                aria-busy={loading}
                className="relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-orange-600 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:cursor-not-allowed disabled:bg-orange-300 aria-busy:cursor-wait aria-busy:bg-orange-600"
              >
                {/* Light sweeping across the button while sending */}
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
                  <Send className="relative h-4 w-4" aria-hidden="true" />
                )}
                <span className="relative">{loading ? t("sending") : t("sendLink")}</span>
              </button>
            </motion.div>

            {/* What happens next */}
            <ol className="grid gap-2 border-t border-gray-100 pt-5 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step} className="flex items-start gap-2.5 text-xs leading-5 text-gray-500 sm:flex-col sm:gap-1.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-orange-50 text-xs font-bold text-orange-600 ring-1 ring-orange-100">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
