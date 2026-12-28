import { getLocale } from "next-intl/server";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const locale = await getLocale();
  const { email } = await searchParams;
  // Address typed on the login page, kept only if it looks like one
  const initialEmail = email && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
  return <ForgotPasswordForm locale={locale} initialEmail={initialEmail} />;
}
