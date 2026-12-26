"use server";

import { cookies, headers } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseServer } from "@/lib/supabaseServer";

const BUSINESS_TYPES = ["installer", "electrician", "builder", "architect", "retailer", "other"] as const;

type ProApplicationInput = {
  first_name: string;
  last_name: string;
  phone: string;
  whatsapp: string | null;
  email: string;
  company_name: string;
  vat: string;
  business_type: (typeof BUSINESS_TYPES)[number];
  address_line1: string;
  address_line2: string | null;
  town: string;
  postcode: string;
  // Stored in the existing "county" column, labelled "Pays" in the admin
  county: string;
};

/**
 * PRO request sent together with the account creation ("je suis professionnel" checked).
 * Same required fields as the /pro-signup form. Returns an error code when incomplete.
 */
function readProApplication(formData: FormData, name: string, email: string):
  | { application: ProApplicationInput; error: null }
  | { application: null; error: string } {
  const field = (key: string) => String(formData.get(key) || "").trim();
  if (formData.get("pro_terms") !== "on") return { application: null, error: "pro_terms" };

  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  const lastName = rest.join(" ");
  const businessType = field("pro_business_type") as ProApplicationInput["business_type"];
  const application: ProApplicationInput = {
    first_name: firstName,
    last_name: lastName,
    phone: field("pro_phone"),
    whatsapp: field("pro_whatsapp") || null,
    email,
    company_name: field("pro_company"),
    vat: field("pro_vat"),
    business_type: BUSINESS_TYPES.includes(businessType) ? businessType : "other",
    address_line1: field("pro_address1"),
    address_line2: field("pro_address2") || null,
    town: field("pro_town"),
    postcode: field("pro_postcode"),
    county: field("pro_country"),
  };

  if (!application.first_name || !application.last_name) return { application: null, error: "pro_full_name" };
  const required = [application.phone, application.company_name, application.vat, application.address_line1, application.town, application.postcode, application.county];
  if (required.some((value) => !value)) return { application: null, error: "pro_required" };
  return { application, error: null };
}

export async function signupWithEmail(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const locale = String(formData.get("locale") || "fr");
  const wantsPro = formData.get("is_pro") === "on";

  // Checked before creating the account, so an incomplete request never leaves a half-done signup
  let proApplication: ProApplicationInput | null = null;
  if (wantsPro) {
    const parsed = readProApplication(formData, String(name || ""), String(email || "").trim());
    if (parsed.error) {
      return { error: { code: parsed.error }, requiresEmailConfirmation: false, proRequested: false, proRequestFailed: false };
    }
    proApplication = parsed.application;
  }
  const requestedNext = String(formData.get("next") || "");
  const next =
    requestedNext.startsWith(`/${locale}/`) && !requestedNext.startsWith("//")
      ? requestedNext
      : `/${locale}/profile`;
  const cookieStore = await cookies();
  const requestHeaders = await headers();
  const origin =
    requestHeaders.get("origin") ||
    process.env.NEXT_PUBLIC_URL ||
    "http://localhost:3000";
  const callbackUrl = new URL("/auth/callback", origin);
  callbackUrl.searchParams.set("next", next);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: any) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
      },
      emailRedirectTo: callbackUrl.toString(),
    }
  });

  if (error || !data.user) {
    console.error("Supabase signup failed:", {
      code: error?.code || "signup_error",
      status: error?.status,
      message: error?.message,
    });

    return {
      error: {
        code: error?.code || "signup_error",
      },
      requiresEmailConfirmation: false,
      proRequested: false,
      proRequestFailed: false,
    };
  }

  // With email confirmation on, Supabase answers an already-used address with a placeholder
  // user that has no identity: never attach a PRO request to it
  const isNewUser = (data.user.identities?.length ?? 0) > 0;
  if (proApplication && !isNewUser) {
    return { error: { code: "email_exists" }, requiresEmailConfirmation: false, proRequested: false, proRequestFailed: false };
  }

  // The new user has no session yet (email to confirm): the request is recorded server-side,
  // for the id Supabase just created. It then shows up in the admin PRO requests as usual.
  let proRequestFailed = false;
  if (proApplication) {
    const { error: applicationError } = await supabaseServer
      .from("pro_applications")
      .insert({ ...proApplication, user_id: data.user.id });
    if (applicationError) {
      proRequestFailed = true;
      console.error("PRO application at signup failed:", applicationError);
    }
  }

  return {
    error: null,
    requiresEmailConfirmation: !data.session,
    proRequested: Boolean(proApplication) && !proRequestFailed,
    proRequestFailed,
  };
}
