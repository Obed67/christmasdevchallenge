const EMAIL_OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const;

export type AuthEmailOtpType = (typeof EMAIL_OTP_TYPES)[number];

export function getSafeNextPath(next: string | null | undefined) {
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }
  return "/dashboard";
}

export function withAuthOk(next: string) {
  const url = new URL(next, "http://local.invalid");
  url.searchParams.set("auth", "ok");
  return `${url.pathname}${url.search}`;
}

export function isAuthEmailOtpType(value: string | null): value is AuthEmailOtpType {
  return EMAIL_OTP_TYPES.includes(value as AuthEmailOtpType);
}

export function getAppOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedHost) {
    const proto = forwardedProto || (process.env.NODE_ENV === "development" ? "http" : "https");
    return `${proto}://${forwardedHost}`;
  }

  return new URL(request.url).origin;
}

export function getAuthCallbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}
