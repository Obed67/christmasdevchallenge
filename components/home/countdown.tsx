"use client";

import { useSyncExternalStore } from "react";

type CountdownProps = {
  /** Date cible au format ISO avec fuseau, ex. 2026-12-22T00:00:00+01:00 */
  target: string;
  label?: string;
  doneLabel?: string;
  compact?: boolean;
};

const UNITS = [
  { key: "days", label: "Jours" },
  { key: "hours", label: "Heures" },
  { key: "minutes", label: "Min" },
  { key: "seconds", label: "Sec" },
] as const;

function subscribe(callback: () => void) {
  const id = window.setInterval(callback, 1000);
  return () => window.clearInterval(id);
}

const getSnapshot = () => Math.floor(Date.now() / 1000);
const getServerSnapshot = () => null;

export function Countdown({
  target,
  label,
  doneLabel = "Le challenge est terminé",
  compact = false,
}: CountdownProps) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const targetSeconds = Math.floor(new Date(target).getTime() / 1000);
  const remaining = now === null ? null : Math.max(0, targetSeconds - now);

  const values: Record<(typeof UNITS)[number]["key"], string> = {
    days: remaining === null ? "--" : String(Math.floor(remaining / 86400)).padStart(2, "0"),
    hours: remaining === null ? "--" : String(Math.floor((remaining % 86400) / 3600)).padStart(2, "0"),
    minutes: remaining === null ? "--" : String(Math.floor((remaining % 3600) / 60)).padStart(2, "0"),
    seconds: remaining === null ? "--" : String(remaining % 60).padStart(2, "0"),
  };

  return (
    <div className="flex flex-col gap-2">
      {(remaining === 0 || label) && (
        <p className="font-mono text-xs text-sky-100/70">{remaining === 0 ? doneLabel : label}</p>
      )}
      <div className="flex items-baseline gap-1 sm:gap-3" role="timer" aria-live="off">
        {UNITS.map((unit) => (
          <div
            key={unit.key}
            className={compact ? "flex min-w-11 flex-col items-center px-1 py-1 sm:min-w-14" : "flex min-w-14 flex-col items-center px-2 py-1 sm:min-w-20"}
          >
            <span className={compact ? "font-sans text-3xl font-black tracking-tight tabular-nums text-white sm:text-4xl" : "font-sans text-4xl font-black tracking-tight tabular-nums text-white sm:text-5xl"}>{values[unit.key]}</span>
            <span className="font-mono text-[0.65rem] uppercase tracking-wider text-sky-200/70">{unit.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
