import { cn } from "@/lib/utils";

export function SiteLoader({
  label = "Un instant…",
  tone = "winter",
  compact = false,
  fill = false,
}: {
  label?: string;
  tone?: "winter" | "dashboard";
  compact?: boolean;
  fill?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "site-loader flex w-full items-center justify-center",
        compact
          ? "min-h-40 px-4 py-10"
          : fill
            ? "absolute inset-0 px-4"
            : "fixed inset-0 z-50 min-h-svh px-4",
        tone === "dashboard" ? "dashboard-app text-[var(--dash-text)]" : "landing-winter text-white",
      )}
    >
      <div className="flex max-w-full flex-col items-center gap-5 text-center">
        <div className="site-loader-mark" aria-hidden="true">
          <span className="site-loader-halo" />
          <svg className="site-loader-ring" viewBox="0 0 72 72">
            <circle className="site-loader-ring-track" cx="36" cy="36" r="30" />
            <circle className="site-loader-ring-arc" cx="36" cy="36" r="30" />
          </svg>
          <span className="site-loader-flake">❄</span>
        </div>
        <p className="max-w-[16rem] px-2 font-mono text-xs tracking-wide text-sky-100/70">
          {label}
        </p>
      </div>
    </div>
  );
}
