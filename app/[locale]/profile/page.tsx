import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, CalendarDays, Mail } from "lucide-react";

import { Navbar, Footer, UserOrders } from "@/components";
import LogoutButton from "@/components/auth/LogoutButton";
import ProStatusCard from "@/components/profile/ProStatusCard";
import ProfileShortcuts from "@/components/profile/ProfileShortcuts";
import SavedAddresses from "@/components/profile/SavedAddresses";
import { createSupabaseServerAuthClient } from "@/lib/supabaseServerAuth";
import type { ProApplication } from "@/types/ProApplicationType";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ editAddress?: string }>;
}) {
  const locale = await getLocale();
  const t = await getTranslations("ProfilePage");
  const supabase = await createSupabaseServerAuthClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    // Keep the email link's target (?editAddress=…) through the login
    const { editAddress } = await searchParams;
    const next = editAddress && /^[0-9a-f-]{36}$/i.test(editAddress)
      ? `/${locale}/profile?editAddress=${editAddress}`
      : null;
    redirect(`/${locale}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  }

  // Own rows only (RLS): loaded here so the page renders without a status flicker
  const [{ data: profile }, { data: application }] = await Promise.all([
    supabase.from("profiles").select("name, is_pro").eq("id", user.id).maybeSingle(),
    supabase.from("pro_applications").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const app = (application as ProApplication | null) ?? null;
  const isPro = profile?.is_pro === true || app?.status === "VERIFIED";
  const displayName: string =
    (user.user_metadata?.full_name as string | undefined) ||
    profile?.name ||
    [app?.first_name, app?.last_name].filter(Boolean).join(" ") ||
    user.email?.split("@")[0] ||
    "";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const memberSince = new Date(user.created_at).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <Navbar />
      <main className="min-h-screen overflow-x-clip bg-gray-50/70 pb-20 pt-[var(--navbar-height)]">
        {/* Identity band */}
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-orange-500/20 blur-3xl"
          />
          <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-24 pt-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-xl font-bold shadow-lg shadow-orange-500/20 sm:h-20 sm:w-20 sm:text-2xl">
                {initials || "?"}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-400">
                  {t("eyebrow")}
                </p>
                <h1 className="mt-1 truncate text-2xl font-bold tracking-tight sm:text-3xl">
                  {t("greeting", { name: displayName })}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-300">
                  {user.email && (
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="truncate">{user.email}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-slate-500" />
                    {t("memberSince", { date: memberSince })}
                  </span>
                  {isPro && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {t("proBadge")}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <LogoutButton variant="dark" />
          </div>
        </section>

        <div className="relative mx-auto -mt-16 grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
          <aside className="min-w-0 space-y-6 lg:sticky lg:top-[calc(var(--navbar-height)+1.5rem)]">
            <ProStatusCard isPro={isPro} application={app} />
            <ProfileShortcuts isPro={isPro} />
            <SavedAddresses />
          </aside>

          <div className="min-w-0 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-8">
            <UserOrders />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
