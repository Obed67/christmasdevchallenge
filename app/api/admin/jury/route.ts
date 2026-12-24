import { NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { isValidRole } from "@/lib/dashboard/access";
import { getLoggedFetch } from "@/lib/http/log-fetch";
import { getErrorMessage } from "@/lib/errors";
import { getAppOrigin, getAuthCallbackUrl } from "@/lib/auth/redirect";

interface AddJuryPayload {
  fullName?: string;
  email?: string;
  specialty?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
  if (!hasSupabaseEnv()) {
    return NextResponse.json(
      { error: "Supabase n'est pas configuré sur cet environnement." },
      { status: 503 },
    );
  }

  let body: AddJuryPayload;
  try {
    body = (await request.json()) as AddJuryPayload;
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 400 });
  }

  const fullName = (body.fullName ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const specialty = (body.specialty ?? "").trim() || "Membre du jury";

  if (fullName.length < 2) {
    return NextResponse.json({ error: "Indique le nom complet du membre du jury." }, { status: 400 });
  }

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Indique une adresse e-mail valide." }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentification administrateur requise." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  const realRole = isValidRole(profile?.role) ? profile.role : "participant";
  if (realRole !== "admin") {
    return NextResponse.json(
      { error: "Seul un administrateur peut ajouter un membre du jury." },
      { status: 403 },
    );
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, role")
    .ilike("email", email)
    .maybeSingle();

  if (existingProfile?.role === "jury" || existingProfile?.role === "admin") {
    return NextResponse.json(
      { error: "Cette adresse e-mail appartient déjà au jury ou à l'administration." },
      { status: 409 },
    );
  }

  if (existingProfile) {
    const { error: promoteError } = await supabase
      .from("profiles")
      .update({ role: "jury", specialty, full_name: fullName })
      .eq("id", existingProfile.id);

    if (promoteError) {
      return NextResponse.json(
        { error: getErrorMessage(promoteError) },
        { status: 400 },
      );
    }
  }

  const { data: existingInvite } = await supabase
    .from("jury_invitations")
    .select("id")
    .ilike("email", email)
    .maybeSingle();

  if (existingInvite && existingProfile) {
    await supabase.from("jury_invitations").update({ status: "actif", full_name: fullName, specialty }).eq("id", existingInvite.id);
    return NextResponse.json({
      ok: true,
      message: `${fullName} a maintenant le rôle jury.`,
    });
  }

  if (existingInvite) {
    return NextResponse.json(
      { error: "Cette adresse e-mail est déjà enregistrée dans le jury." },
      { status: 409 },
    );
  }

  const { error: inviteInsertError } = await supabase.from("jury_invitations").insert({
    full_name: fullName,
    email,
    specialty,
    status: existingProfile ? "actif" : "invite",
    invited_by: user.id,
  });

  if (inviteInsertError) {
    return NextResponse.json(
      { error: getErrorMessage(inviteInsertError) },
      { status: 400 },
    );
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (existingProfile) {
    return NextResponse.json({
      ok: true,
      message: `${fullName} a maintenant le rôle jury.`,
    });
  }

  if (serviceRoleKey && supabaseUrl) {
    const adminClient = createSupabaseAdmin(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { fetch: getLoggedFetch("server") },
    });

    const redirectTo = getAuthCallbackUrl(
      getAppOrigin(request),
      "/auth/reset-password?from=invite",
    );

    const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName, role: "jury", specialty },
      redirectTo,
    });

    if (inviteError) {
      return NextResponse.json({
        ok: true,
        message: `Invitation enregistrée pour ${email}. L'e-mail n'a pas pu être envoyé : ${getErrorMessage(inviteError)}`,
      });
    }

    return NextResponse.json({
      ok: true,
      message: `Invitation envoyée à ${email}.`,
    });
  }

  return NextResponse.json({
    ok: true,
    message: `Invitation enregistrée pour ${email}. Dès que cette personne crée un compte avec cet e-mail, elle recevra le rôle jury.`,
  });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
