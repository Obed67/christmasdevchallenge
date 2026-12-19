"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";
import { ArrowLeft, ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Snow } from "@/components/home/snow";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type AuthMode = "signup" | "login";

type FieldName = "fullName" | "email" | "password";
type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

const EMPTY_VALUES: FormValues = { fullName: "", email: "", password: "" };

const COPY: Record<AuthMode, { lead: string; accent: string; subtitle: string; mobileLead: string }> = {
  signup: {
    lead: "Entre dans",
    accent: "le défi.",
    subtitle: "Crée ton compte et prépare ton sapin de Noël web.",
    mobileLead: "Crée ton compte et prépare ton sapin de Noël web.",
  },
  login: {
    lead: "Content de",
    accent: "te revoir.",
    subtitle:
      "Retrouve ton espace participant, suis les dates du challenge et prépare la présentation de ton sapin.",
    mobileLead: "Retrouve ton espace participant du Christmas Dev Challenge.",
  },
};

const FIELD_CLASS =
  "h-11 w-full rounded-xl border-white/15 bg-white/[0.05] px-3.5 text-base text-white transition-colors placeholder:text-sky-100/35 focus-visible:border-sky-200/60 focus-visible:ring-sky-200/20 aria-invalid:border-rose-300/70 aria-invalid:ring-rose-300/20 sm:h-12 md:text-[0.9375rem] dark:bg-white/[0.05]";

const LABEL_CLASS = "text-sm font-medium text-sky-100/90";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        fill="#EA4335"
        d="M12 10.2v3.6h5.1c-.2 1.2-.9 2.3-1.9 3l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7 0-.7-.1-1.3-.2-1.9H12z"
      />
      <path
        fill="#34A853"
        d="M6.6 14.3 5.7 15l-2.5 1.9C4.8 20.1 8.1 22 12 22c2.7 0 5-.9 6.7-2.4l-3.1-2.4c-.9.6-2 1-3.6 1-2.8 0-5.1-1.9-6-4.4z"
      />
      <path
        fill="#4A90E2"
        d="M3.2 7.1C2.4 8.6 2 10.2 2 12s.4 3.4 1.2 4.9l3.4-2.6C6.2 13.4 6 12.7 6 12s.2-1.4.6-2.3L3.2 7.1z"
      />
      <path
        fill="#FBBC05"
        d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C16.9 3.1 14.7 2 12 2 8.1 2 4.8 3.9 3.2 7.1l3.4 2.6C7 7.9 9.2 6 12 6z"
      />
    </svg>
  );
}

function validate(mode: AuthMode, values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (mode === "signup" && values.fullName.trim().length < 2) {
    errors.fullName = "Indique ton nom complet.";
  }

  if (!values.email.trim()) {
    errors.email = "Indique ton adresse email.";
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Cette adresse email ne semble pas valide.";
  }

  if (!values.password) {
    errors.password = "Indique ton mot de passe.";
  } else if (mode === "signup" && values.password.length < 8) {
    errors.password = "Ton mot de passe doit contenir au moins 8 caractères.";
  }

  return errors;
}

function authErrorMessage(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email ou mot de passe incorrect.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Confirme ton adresse email avant de te connecter.";
  }
  if (normalized.includes("user already registered")) {
    return "Un compte existe déjà avec cet email. Connecte-toi.";
  }
  if (
    normalized.includes("rate limit") ||
    normalized.includes("too many") ||
    normalized.includes("for security purposes") ||
    normalized.includes("over_email_send_rate_limit")
  ) {
    return "Trop de tentatives. Réessaie dans un instant.";
  }
  if (normalized.includes("password")) {
    return "Le mot de passe ne respecte pas les règles de sécurité.";
  }
  if (
    normalized.includes(".env.local") ||
    (normalized.includes("supabase") && (normalized.includes("manquantes") || normalized.includes("missing")))
  ) {
    return "L'authentification n'est pas encore configurée. Ajoute les clés Supabase dans .env.local.";
  }
  return "Une erreur est survenue. Réessaie dans un instant.";
}

function getCallbackUrl(next = "/") {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const initialMode: AuthMode = modeParam === "connexion" || modeParam === "login" ? "login" : "signup";
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);

  const isSignup = mode === "signup";
  const copy = COPY[mode];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-auth-enter]", {
        y: 22,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.09,
        clearProps: "transform,opacity",
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = [panelRef.current, ...(titleRef.current ? Array.from(titleRef.current.children) : [])].filter(
      (el): el is HTMLElement => el !== null,
    );
    const tween = gsap.fromTo(
      targets,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: "power2.out", stagger: 0.05, clearProps: "transform,opacity" },
    );
    return () => {
      tween.kill();
    };
  }, [mode]);

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setMode(next);
    setErrors({});
    setForgotNotice(false);
    setShowPassword(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "login") url.searchParams.set("mode", "connexion");
      else url.searchParams.delete("mode");
      window.history.replaceState(window.history.state, "", url);
    }
  }

  function updateField(name: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(mode, values);
    setErrors(nextErrors);
    const fieldMessages = Object.values(nextErrors).filter((message): message is string => Boolean(message));
    if (fieldMessages.length > 0) {
      fieldMessages.forEach((message) => toastError(message));
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const email = values.email.trim();
      const password = values.password;

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: values.fullName.trim() },
            emailRedirectTo: getCallbackUrl("/"),
          },
        });

        if (error) {
          toastError(authErrorMessage(error.message));
          return;
        }

        if (data.user && data.user.identities?.length === 0) {
          toastError("Un compte existe déjà avec cet email. Connecte-toi.");
          return;
        }

        if (!data.session) {
          toastSuccess("Compte créé. Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.");
          return;
        }

        toastSuccess("Compte créé. Tu es connecté.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toastError(authErrorMessage(error.message));
          return;
        }

        toastSuccess("Connexion réussie.");
      }

      router.push("/");
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toastError(authErrorMessage(message));
    } finally {
      setPending(false);
    }
  }

  async function handleGoogle() {
    setPending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getCallbackUrl("/"),
        },
      });
      if (error) {
        toastError(authErrorMessage(error.message));
        setPending(false);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toastError(authErrorMessage(message));
      setPending(false);
    }
  }

  async function handleForgotPassword() {
    setForgotNotice(true);
    const email = values.email.trim();
    if (!email || !EMAIL_PATTERN.test(email)) {
      toastError("Indique ton adresse email pour réinitialiser le mot de passe.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getCallbackUrl("/auth/reset-password"),
      });
      if (error) {
        toastError(authErrorMessage(error.message));
        return;
      }
      toastSuccess("Si un compte existe pour cet email, un lien de réinitialisation vient d'être envoyé.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toastError(authErrorMessage(message));
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={rootRef} className="landing-winter relative isolate flex min-h-[100svh] flex-col overflow-x-clip text-white">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="orb orb-a absolute -top-40 left-[10%] size-[40rem] rounded-full bg-blue-500/35" />
        <div className="orb orb-b absolute top-[30%] -right-40 size-[36rem] rounded-full bg-sky-400/25" />
        <div className="orb orb-c absolute bottom-[-15%] left-[-10%] size-[38rem] rounded-full bg-indigo-500/30" />
        <div className="aurora absolute inset-x-[-20%] top-[-10%] h-[60vh]" />
        <div className="grain absolute inset-0" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <Snow />
      </div>

      <header className="relative z-20 px-4 pt-4 sm:px-6 sm:pt-5 lg:px-10">
        <div className="mx-auto flex w-full max-w-[84rem] items-center justify-between gap-3">
          <Link
            href="/"
            className="glass inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-pill px-3 py-2 text-xs font-medium whitespace-nowrap text-sky-100/85 transition-colors hover:bg-white/10 hover:text-white min-[400px]:gap-2 min-[400px]:px-3.5 min-[400px]:text-sm sm:px-4"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span className="hidden min-[380px]:inline">Retour à l&apos;accueil</span>
            <span className="min-[380px]:hidden">Retour</span>
          </Link>

          <Link
            href="/"
            aria-label="christmas_dev_challenge · accueil"
            className="glass-strong flex min-w-0 shrink items-center gap-2 rounded-pill py-1.5 pr-3 pl-1.5 font-mono text-[0.6875rem] tracking-tight whitespace-nowrap text-white transition-opacity hover:opacity-90 min-[400px]:text-xs min-[400px]:tracking-wide sm:gap-2.5 sm:pr-4"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-blue-950 sm:size-7">❄</span>
            <span>christmas_dev_challenge</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-8">
        <div className="mx-auto grid w-full max-w-[84rem] items-center gap-10 lg:grid-cols-12 lg:gap-8">
          <section
            aria-labelledby="auth-title"
            className="hidden lg:col-span-6 lg:flex lg:flex-col lg:items-center lg:justify-center lg:gap-10 lg:pr-6 lg:text-center"
          >
            <div ref={titleRef} data-auth-enter className="max-w-xl">
              <h1 id="auth-title" className="font-sans leading-[0.98] font-black tracking-[-0.06em]">
                <span className="block text-[clamp(3rem,5.6vw,5.75rem)]">{copy.lead}</span>
                <span className="serif-italic mt-1 block text-[clamp(3.4rem,6.6vw,6.75rem)] leading-[1.02] font-normal tracking-[-0.03em] text-sky-100">
                  {copy.accent}
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-sky-100/80 xl:text-lg">{copy.subtitle}</p>
            </div>
          </section>

          <section className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-[30rem]">
            <div data-auth-enter className="mb-6 text-center lg:hidden">
              <h1 className="font-sans text-[clamp(2.1rem,8vw,3rem)] leading-[1.05] font-black tracking-[-0.05em]">
                {copy.lead} <span className="serif-italic font-normal tracking-[-0.02em] text-sky-100">{copy.accent}</span>
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sky-100/75 sm:text-base">{copy.mobileLead}</p>
            </div>

            <div
              data-auth-enter
              className="criteria-glass relative overflow-hidden rounded-[1.75rem] p-5 min-[380px]:p-6 sm:rounded-[2rem] sm:p-8"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-sky-300/20 blur-3xl"
              />

              <div className="relative">
                <div
                  role="tablist"
                  aria-label="Choisir entre inscription et connexion"
                  className="relative grid grid-cols-2 rounded-pill border border-white/10 bg-white/[0.06] p-1"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-pill bg-white shadow-[0_8px_24px_-10px_rgb(224_242_254/0.8)] transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
                      !isSignup && "translate-x-full",
                    )}
                  />
                  {(
                    [
                      ["signup", "Inscription"],
                      ["login", "Connexion"],
                    ] as const
                  ).map(([value, label]) => {
                    const active = mode === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="tab"
                        id={"auth-tab-" + value}
                        aria-selected={active}
                        aria-controls="auth-panel"
                        onClick={() => switchMode(value)}
                        className={cn(
                          "relative z-10 min-h-10 rounded-pill text-sm font-medium transition-colors duration-300 outline-none focus-visible:ring-3 focus-visible:ring-sky-200/40",
                          active ? "font-semibold text-blue-950" : "text-sky-100/75 hover:text-white",
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div ref={panelRef} id="auth-panel" role="tabpanel" aria-labelledby={"auth-tab-" + mode} className="mt-6">
                  <Button
                    type="button"
                    onClick={handleGoogle}
                    disabled={pending}
                    className="glass-strong glass-shine min-h-12 w-full rounded-pill border-white/20 bg-white/[0.08] px-5 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-white/[0.14]"
                  >
                    <GoogleIcon className="size-5" />
                    Continuer avec Google
                  </Button>

                  <div className="my-5 flex items-center gap-3 sm:my-6" aria-hidden>
                    <span className="h-px flex-1 bg-white/10" />
                    <span className="font-mono text-[11px] tracking-[0.16em] text-sky-100/50 uppercase">ou par email</span>
                    <span className="h-px flex-1 bg-white/10" />
                  </div>

                  <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
                    {isSignup && (
                      <div className="flex flex-col gap-2">
                        <Label htmlFor="auth-fullName" className={LABEL_CLASS}>
                          Nom complet
                        </Label>
                        <Input
                          id="auth-fullName"
                          name="fullName"
                          autoComplete="name"
                          placeholder="Sonagnon Obed"
                          value={values.fullName}
                          onChange={(e) => updateField("fullName", e.target.value)}
                          aria-invalid={errors.fullName ? true : undefined}
                          className={FIELD_CLASS}
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      <Label htmlFor="auth-email" className={LABEL_CLASS}>
                        Adresse email
                      </Label>
                      <Input
                        id="auth-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="toi@exemple.com"
                        value={values.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        aria-invalid={errors.email ? true : undefined}
                        className={FIELD_CLASS}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="auth-password" className={LABEL_CLASS}>
                          Mot de passe
                        </Label>
                        {!isSignup && (
                          <button
                            type="button"
                            onClick={handleForgotPassword}
                            aria-expanded={forgotNotice}
                            className="rounded-sm text-xs text-sky-100/65 underline-offset-4 transition-colors outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-sky-200/40"
                          >
                            Mot de passe oublié ?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Input
                          id="auth-password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete={isSignup ? "new-password" : "current-password"}
                          minLength={isSignup ? 8 : undefined}
                          placeholder="••••••••"
                          value={values.password}
                          onChange={(e) => updateField("password", e.target.value)}
                          aria-invalid={errors.password ? true : undefined}
                          aria-describedby={isSignup && !errors.password ? "auth-password-hint" : undefined}
                          className={cn(FIELD_CLASS, "pr-12")}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                          aria-pressed={showPassword}
                          className="absolute inset-y-0 right-1.5 my-auto flex size-9 items-center justify-center rounded-lg text-sky-100/60 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-sky-200/40"
                        >
                          {showPassword ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
                        </button>
                      </div>
                      {isSignup && !errors.password && (
                        <p id="auth-password-hint" className="text-xs text-sky-100/50">
                          8 caractères minimum
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={pending}
                      className="mt-1 min-h-12 w-full rounded-pill bg-white px-6 text-[0.9375rem] font-semibold text-blue-950 shadow-[0_14px_40px_-16px_rgb(224_242_254/0.9)] transition-colors hover:bg-sky-100"
                    >
                      {pending ? "Patiente…" : isSignup ? "Créer mon compte" : "Se connecter"}
                      <ArrowUpRight className="size-4" aria-hidden />
                    </Button>
                  </form>
                </div>

                <p className="mt-6 text-center text-sm text-sky-100/70">
                  {isSignup ? "Déjà inscrit ?" : "Pas encore inscrit ?"}{" "}
                  <button
                    type="button"
                    onClick={() => switchMode(isSignup ? "login" : "signup")}
                    className="rounded-sm font-semibold text-white underline decoration-sky-200/40 underline-offset-4 transition-colors outline-none hover:decoration-sky-100 focus-visible:ring-3 focus-visible:ring-sky-200/40"
                  >
                    {isSignup ? "Se connecter" : "Créer un compte"}
                  </button>
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
