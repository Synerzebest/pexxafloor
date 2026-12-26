"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, Briefcase, Check, Loader2, UserPlus, Mail, MailCheck, User, TriangleAlert } from "lucide-react";
import { signupWithEmail } from "@/app/actions/signupEmail";
import PasswordInput from "@/components/ui/PasswordInput";
import AuthShell, { AuthAlert, AuthDivider, GoogleButton, authInputClass } from "@/components/auth/AuthShell";

export default function SignupForm({
  locale,
  nextPath,
  initialPro = false,
}: {
  locale: string;
  nextPath?: string;
  /** /signup?pro=1 ("Devenir PRO" while logged out): PRO request already switched on */
  initialPro?: boolean;
}) {
  const t = useTranslations("Signup");
  const tPro = useTranslations("ProSignup");
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  // "Je suis professionnel": the PRO request is sent together with the account creation
  const [isPro, setIsPro] = useState(initialPro);
  const [pro, setPro] = useState({ company: "", vat: "", businessType: "installer", phone: "", whatsapp: "", address1: "", postcode: "", town: "", country: tPro("defaultCountry") });
  const [proTerms, setProTerms] = useState(false);
  const [proOutcome, setProOutcome] = useState<"sent" | "failed" | null>(null);
  // Loading message: "creating your account", then (PRO) "sending your PRO application"
  const [loadingStep, setLoadingStep] = useState<"account" | "pro">("account");
  useEffect(() => {
    if (!loading) {
      setLoadingStep("account");
      return;
    }
    if (!isPro) return;
    const timer = setTimeout(() => setLoadingStep("pro"), 1200);
    return () => clearTimeout(timer);
  }, [loading, isPro]);
  const setProField = (key: keyof typeof pro) => (event: { target: { value: string } }) =>
    setPro((current) => ({ ...current, [key]: event.target.value }));
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const fieldErrors: Record<FieldKey, string | null> = {
    name: name.trim() ? null : t("errors.name_missing"),
    email: EMAIL_PATTERN.test(email.trim()) ? null : t("fields.emailInvalid"),
    password: pwd.length >= 8 ? null : t("errors.tooShort"),
  };
  // Errors appear once a field is left, not while the user is still typing in it.
  const visibleError = (field: FieldKey) =>
    (touched[field] || submitted) ? fieldErrors[field] : null;
  const touch = (field: FieldKey) => () => setTouched((current) => ({ ...current, [field]: true }));

  // onSubmit rather than <form action>: with React 19, state set inside a form action is only
  // rendered when the action ends, so the loading state would never be visible
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    // Collected now, before the fields get disabled (disabled fields are left out of FormData)
    void handleSubmit(new FormData(event.currentTarget));
  }

  async function handleSubmit(formData: FormData) {
    setErr(null);
    setSubmitted(true);

    const firstInvalid = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLInputElement>(`#signup-${firstInvalid}`)?.focus();
      return;
    }

    if (isPro) {
      const proError = proValidationError();
      if (proError) {
        setErr(t(`errors.${proError}`));
        return;
      }
    }

    try {
      setLoading(true);
      if (nextPath) formData.set("next", nextPath);
      formData.set("locale", locale);
      const result = await signupWithEmail(formData);

      if (result.error) {
        const errorKeyByCode: Record<string, string> = {
          email_exists: "errors.emailAlreadyUsed",
          user_already_exists: "errors.emailAlreadyUsed",
          weak_password: "errors.weakPassword",
          over_email_send_rate_limit: "errors.emailRateLimit",
          over_request_rate_limit: "errors.requestRateLimit",
          email_address_not_authorized: "errors.emailNotAuthorized",
          signup_disabled: "errors.signupDisabled",
          email_provider_disabled: "errors.signupDisabled",
          pro_full_name: "errors.pro_full_name",
          pro_required: "errors.pro_required",
          pro_terms: "errors.pro_terms",
        };

        setErr(t(errorKeyByCode[result.error.code] || "errors.generic"));
        return;
      }

      if (result.proRequested) setProOutcome("sent");
      if (result.proRequestFailed) setProOutcome("failed");

      if (result.requiresEmailConfirmation) {
        setConfirmationSent(true);
        return;
      }

      // Logged in straight away: the profile shows the PRO request status; if it could not be
      // recorded, the PRO form is the place to send it again
      router.replace(result.proRequestFailed ? `/${locale}/pro-signup` : nextPath || `/${locale}/profile`);
      router.refresh();
    } catch (error) {
      console.error("Signup failed:", error);
      setErr(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  function proValidationError() {
    if (name.trim().split(/\s+/).length < 2) return "pro_full_name";
    const required = [pro.company, pro.vat, pro.phone, pro.address1, pro.postcode, pro.town];
    if (required.some((value) => !value.trim())) return "pro_required";
    if (!proTerms) return "pro_terms";
    return null;
  }

  const loginHref = `/${locale}/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;

  if (confirmationSent) {
    return (
      <AuthShell locale={locale}>
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-orange-50 text-orange-600">
            <MailCheck className="h-8 w-8" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-gray-900">
            {t("confirmation.title")}
          </h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            {t("confirmation.description")}
          </p>
          <p className="mt-3 break-all font-medium text-gray-900">{email}</p>
          <div className="mt-6 rounded-xl border border-orange-100 bg-orange-50 p-4 text-left text-sm leading-6 text-orange-900">
            {t("confirmation.instructions")}
          </div>
          {proOutcome && (
            <div
              className={`mt-3 flex items-start gap-3 rounded-xl border p-4 text-left text-sm leading-6 ${
                proOutcome === "sent"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {proOutcome === "sent" ? (
                <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              )}
              {t(proOutcome === "sent" ? "pro.sent" : "pro.failed")}
            </div>
          )}
          <Link
            href={loginHref}
            className="mt-7 inline-flex rounded-xl bg-gray-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            {t("confirmation.login")}
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      locale={locale}
      title={t("title")}
      subtitle={t("subtitle")}
      wide={isPro}
      footer={
        <>
          {t("alreadyAccount")}{" "}
          <Link href={loginHref} className="font-semibold text-orange-600 transition hover:text-orange-700">
            {t("login")}
          </Link>
        </>
      }
    >
      {!isPro && (
        <>
          <GoogleButton
            href={`/auth/login/google?next=${encodeURIComponent(nextPath || `/${locale}/profile`)}`}
            label={t("google")}
          />
          <AuthDivider label={t("or")} />
        </>
      )}

      <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-4">
        {/* PRO: account on the left, PRO request on the right (desktop), so the form grows sideways, not down */}
        {/* Locked and dimmed while sending (the form data is already collected at that point) */}
        <fieldset
          disabled={loading}
          className={`transition-opacity duration-300 ${loading ? "pointer-events-none opacity-60" : ""} ${
            isPro ? "space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0" : ""
          }`}
        >
        <div className="space-y-3">
        <Field
          id="signup-name"
          label={t("name")}
          error={visibleError("name")}
          hint={isPro ? <p className="text-gray-500">{t("pro.nameHint")}</p> : undefined}
        >
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={touch("name")}
              {...fieldA11y("signup-name", visibleError("name"))}
              className={`${inputClass(visibleError("name"))} pl-11 pr-4`}
            />
          </div>
        </Field>

        <Field id="signup-email" label={t("email")} error={visibleError("email")}>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              id="signup-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={touch("email")}
              {...fieldA11y("signup-email", visibleError("email"))}
              className={`${inputClass(visibleError("email"))} pl-11 pr-4`}
            />
          </div>
        </Field>

        <Field
          id="signup-password"
          label={t("password")}
          error={visibleError("password")}
          hint={<Hint ok={pwd.length >= 8}>{t("fields.passwordHint")}</Hint>}
        >
          <PasswordInput
            id="signup-password"
            name="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            onBlur={touch("password")}
            {...fieldA11y("signup-password", visibleError("password"))}
            className={inputClass(visibleError("password"))}
          />
        </Field>

        {/* "Je suis professionnel" */}
        <label
          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
            isPro ? "border-orange-300 bg-orange-50/70" : "border-gray-200 hover:border-orange-200"
          }`}
        >
          <input
            type="checkbox"
            name="is_pro"
            checked={isPro}
            onChange={(event) => {
              setIsPro(event.target.checked);
              setErr(null);
            }}
            className="peer sr-only"
          />
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg transition ${
              isPro ? "bg-orange-500 text-white" : "bg-orange-50 text-orange-600"
            }`}
          >
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-gray-900">{t("pro.toggleTitle")}</span>
            <span className="mt-0.5 block text-xs leading-5 text-gray-500">
              {isPro ? t("pro.googleHint") : t("pro.toggleText")}
            </span>
          </span>
          {/* Switch */}
          <span
            aria-hidden="true"
            className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-4 peer-focus-visible:ring-orange-200 ${
              isPro ? "bg-orange-500" : "bg-gray-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                isPro ? "left-[22px]" : "left-0.5"
              }`}
            />
          </span>
        </label>

        </div>

        <AnimatePresence initial={false}>
          {isPro && (
            <motion.fieldset
              key="pro-fields"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.3, ease: "easeOut", delay: 0.1 }}
            >
              <div className="space-y-2.5 rounded-xl border border-orange-100 bg-orange-50/30 p-3.5">
                <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-600">
                  {t("pro.sectionTitle")}
                </legend>

                {/* 4 rows of 2, read in order: company → contact → address */}
                <div className="grid gap-x-3 gap-y-2.5 sm:grid-cols-2">
                  <ProInput id="pro_company" label={tPro("company")} value={pro.company} onChange={setProField("company")} autoComplete="organization" />
                  <ProInput id="pro_vat" label={tPro("vat")} value={pro.vat} onChange={setProField("vat")} placeholder="BE0123456789" />
                  <div className="space-y-1">
                    <label htmlFor="pro_business_type" className="text-xs font-medium text-gray-700">{tPro("businessType")}</label>
                    <select
                      id="pro_business_type"
                      name="pro_business_type"
                      value={pro.businessType}
                      onChange={setProField("businessType")}
                      className={`${compactInputClass} px-3`}
                    >
                      {BUSINESS_TYPES.map((type) => (
                        <option key={type} value={type}>{tPro(`businessTypes.${type}`)}</option>
                      ))}
                    </select>
                  </div>
                  <ProInput id="pro_phone" label={tPro("phone")} value={pro.phone} onChange={setProField("phone")} type="tel" autoComplete="tel" />
                  <ProInput id="pro_whatsapp" label={tPro("whatsapp")} value={pro.whatsapp} onChange={setProField("whatsapp")} type="tel" optional={tPro("optional")} />
                  <ProInput id="pro_address1" label={tPro("addr1")} value={pro.address1} onChange={setProField("address1")} autoComplete="address-line1" />
                </div>
                <div className="grid gap-x-3 gap-y-2.5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
                  <ProInput id="pro_postcode" label={tPro("postcode")} value={pro.postcode} onChange={setProField("postcode")} autoComplete="postal-code" />
                  <ProInput id="pro_town" label={tPro("town")} value={pro.town} onChange={setProField("town")} autoComplete="address-level2" />
                  <ProInput id="pro_country" label={tPro("county")} value={pro.country} onChange={setProField("country")} autoComplete="country-name" />
                </div>
              </div>
            </motion.fieldset>
          )}
        </AnimatePresence>
        </fieldset>

        {isPro && (
                <label className="flex items-start gap-3 text-xs leading-5 text-gray-600">
                  <input
                    type="checkbox"
                    name="pro_terms"
                    checked={proTerms}
                    onChange={(event) => setProTerms(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-orange-600"
                  />
                  <span>
                    {tPro("accept.prefix")}{" "}
                    <Link href={`/${locale}/terms`} target="_blank" className="font-medium text-orange-600 underline hover:text-orange-700">
                      {tPro("accept.terms")}
                    </Link>{" "}
                    {tPro("accept.and")}{" "}
                    <Link href={`/${locale}/privacy`} target="_blank" className="font-medium text-orange-600 underline hover:text-orange-700">
                      {tPro("accept.privacy")}
                    </Link>
                  </span>
                </label>
        )}

        {err && <AuthAlert tone="error">{err}</AuthAlert>}

        <button
          disabled={loading}
          aria-busy={loading}
          className={`relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl py-3 font-semibold text-white shadow-sm transition focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:cursor-wait ${
            loading ? "bg-orange-500" : "bg-orange-600 hover:bg-orange-700"
          }`}
        >
          {/* Indeterminate progress: a light band sweeping across the button */}
          {loading && (
            <motion.span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              initial={{ x: "-100%" }}
              animate={{ x: "300%" }}
              transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          <span className="relative flex items-center gap-2">
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={loading ? `loading-${loadingStep}` : "idle"}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {loading ? t(`loading.${loadingStep}`) : isPro ? t("pro.cta") : t("cta")}
              </motion.span>
            </AnimatePresence>
          </span>
          {/* Thin progress line at the bottom edge */}
          {loading && (
            <motion.span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-0.5 bg-white/80"
              initial={{ width: "0%" }}
              animate={{ width: isPro ? "90%" : "80%" }}
              transition={{ duration: isPro ? 3 : 2, ease: "easeOut" }}
            />
          )}
        </button>
        <p className="sr-only" aria-live="polite">
          {loading ? t(`loading.${loadingStep}`) : ""}
        </p>
      </form>
    </AuthShell>
  );
}

// PRO request fields: a bit lower than the account fields so the two-column form fits on one screen
const compactInputClass = authInputClass.replace("py-2.5", "py-2").concat(" text-sm");

const BUSINESS_TYPES = ["installer", "electrician", "builder", "architect", "retailer", "other"] as const;

function ProInput({
  id,
  label,
  optional,
  ...props
}: {
  id: string;
  label: string;
  optional?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-gray-700">
        {label}
        {optional && <span className="ml-1 font-normal text-gray-400">({optional})</span>}
      </label>
      <input id={id} name={id} type="text" {...props} className={`${compactInputClass} px-3`} />
    </div>
  );
}

type FieldKey = "name" | "email" | "password";
const FIELD_ORDER: FieldKey[] = ["name", "email", "password"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function inputClass(error: string | null) {
  return error
    ? authInputClass.replace("border-gray-300", "border-red-400").replace("focus:border-orange-500 focus:ring-orange-100", "focus:border-red-500 focus:ring-red-100")
    : authInputClass;
}

function fieldA11y(id: string, error: string | null) {
  return {
    "aria-invalid": Boolean(error),
    "aria-describedby": `${id}-message`,
  };
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error: string | null;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
      </label>
      {children}
      {/* Only takes space when there is something to show */}
      <div id={`${id}-message`} aria-live="polite" className="text-xs empty:hidden">
        {error ? <p className="text-red-600">{error}</p> : hint}
      </div>
    </div>
  );
}

function Hint({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p className={`flex items-center gap-1 transition-colors ${ok ? "text-emerald-600" : "text-gray-500"}`}>
      <Check className={`h-3.5 w-3.5 transition-opacity ${ok ? "opacity-100" : "opacity-40"}`} aria-hidden="true" />
      {children}
    </p>
  );
}
