"use client";

import { roleHomePath } from "@/lib/roleHome";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { motion, useAnimationControls } from "framer-motion";
import { CircleAlert, Loader2, Mail, LogInIcon } from "lucide-react";
import { loginWithEmail } from "@/app/actions/loginEmail";
import { useAuth } from "@/context/AuthProvider";
import PasswordInput from "@/components/ui/PasswordInput";
import AuthShell, { AuthAlert, AuthDivider, GoogleButton, authInputClass } from "@/components/auth/AuthShell";

const LAST_EMAIL_KEY = "pexx:last-login-email";

export default function LoginForm({
  locale,
  passwordUpdated = false,
  nextPath,
}: {
  locale: string;
  passwordUpdated?: boolean;
  nextPath?: string;
}) {
  const t = useTranslations("Login");
  const router = useRouter();
  const { refreshUser } = useAuth();
  const safeNextPath =
    nextPath?.startsWith(`/${locale}/`) && !nextPath.startsWith(`//`)
      ? nextPath
      : undefined;

  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const shake = useAnimationControls();

  // Returning customers: the last address used on this device is already filled in
  useEffect(() => {
    const saved = localStorage.getItem(LAST_EMAIL_KEY);
    if (saved) setEmail((current) => current || saved);
  }, []);

  const detectCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(event.getModifierState?.("CapsLock") === true);

  // Error message + a short shake of the card
  const fail = (message: string) => {
    setErr(message);
    void shake.start({ x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.4 } });
  };

  // onSubmit rather than <form action>: with React 19, state set inside a form action is only
  // rendered when the action ends, so the loading spinner would never be visible
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    void handleSubmit(new FormData(event.currentTarget));
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setErr(null);

    try {
      const result = await loginWithEmail(formData);

      if (result.error) {
        if (result.error.code === "email_not_confirmed") {
          fail(t("errors.emailNotConfirmed"));
        } else if (result.error.code === "invalid_credentials") {
          fail(t("errors.invalidCredentials"));
        } else {
          fail(t("errors.generic"));
        }
        return;
      }

      const user = await refreshUser();

      if (!user) {
        fail(t("errors.sessionSync"));
        return;
      }

      localStorage.setItem(LAST_EMAIL_KEY, email.trim());
      router.replace(
        roleHomePath(result.userRole, locale) || safeNextPath || `/${locale}/profile`
      );
      router.refresh();
    } catch (error) {
      console.error("Login failed:", error);
      fail(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      locale={locale}
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <>
          {t("noAccount")}{" "}
          <a
            href={`/${locale}/signup${safeNextPath ? `?next=${encodeURIComponent(safeNextPath)}` : ""}`}
            className="font-semibold text-orange-600 transition hover:text-orange-700"
          >
            {t("createAccount")}
          </a>
        </>
      }
    >
      {passwordUpdated && (
        <div className="mb-6">
          <AuthAlert tone="success">{t("passwordUpdated")}</AuthAlert>
        </div>
      )}

      <GoogleButton
        href={`/auth/login/google?next=${encodeURIComponent(safeNextPath || `/${locale}/profile`)}`}
        label={t("google")}
      />

      <AuthDivider label={t("or")} />

      <motion.form animate={shake} onSubmit={onSubmit} className="space-y-5">
        {/* Hidden fields for server action */}
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="password" value={pwd} />

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-sm font-medium text-gray-700">
            {t("email")}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              id="login-email"
              type="email"
              name="emailField"
              autoComplete="email"
              required
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${authInputClass} pl-11 pr-4`}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="login-password" className="text-sm font-medium text-gray-700">
              {t("password")}
            </label>
            <a
              href={`/${locale}/forgot-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ""}`}
              className="text-sm font-medium text-orange-600 transition hover:text-orange-700"
            >
              {t("forgotPassword")}
            </a>
          </div>
          <PasswordInput
            id="login-password"
            name="passwordField"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            onKeyDown={detectCapsLock}
            onKeyUp={detectCapsLock}
            onBlur={() => setCapsLock(false)}
            className={authInputClass}
          />
          {capsLock && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {t("capsLock")}
            </p>
          )}
        </div>

        {err && <AuthAlert tone="error">{err}</AuthAlert>}

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="relative flex w-full overflow-hidden items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:cursor-not-allowed disabled:bg-orange-300"
        >
          {/* Light sweeping across the button while signing in */}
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
            <Loader2 className="relative h-5 w-5 animate-spin" />
          ) : (
            <LogInIcon className="relative h-5 w-5" />
          )}
          <span className="relative">{loading ? t("loading") : t("cta")}</span>
        </button>
      </motion.form>
    </AuthShell>
  );
}
