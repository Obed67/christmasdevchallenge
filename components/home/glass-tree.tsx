import { cn } from "@/lib/utils";

type Light = { x: number; y: number; delay: number };

const LIGHTS: Light[] = [
  { x: 196, y: 128, delay: 0 },
  { x: 218, y: 160, delay: 0.6 },
  { x: 174, y: 196, delay: 1.1 },
  { x: 232, y: 214, delay: 0.3 },
  { x: 150, y: 262, delay: 1.5 },
  { x: 208, y: 250, delay: 0.9 },
  { x: 262, y: 286, delay: 0.2 },
  { x: 128, y: 330, delay: 1.8 },
  { x: 190, y: 318, delay: 0.5 },
  { x: 246, y: 346, delay: 1.3 },
  { x: 290, y: 362, delay: 0.8 },
  { x: 104, y: 402, delay: 0.1 },
  { x: 166, y: 388, delay: 1.6 },
  { x: 224, y: 414, delay: 1.0 },
  { x: 282, y: 394, delay: 0.4 },
  { x: 322, y: 424, delay: 1.9 },
];

/** Sapin en verre dépoli : plusieurs étages translucides, une étoile et des lumières. */
export function GlassTree({ className, idPrefix = "tree" }: { className?: string; idPrefix?: string }) {
  const tier = `${idPrefix}-glass-tier`;
  const edge = `${idPrefix}-glass-edge`;
  const glow = `${idPrefix}-tree-glow`;
  const frost = `${idPrefix}-frost`;
  const softGlow = `${idPrefix}-soft-glow`;
  return (
    <svg
      viewBox="0 0 420 560"
      role="img"
      aria-label="Sapin de Noël en verre"
      className={cn("h-auto w-full overflow-visible", className)}
    >
      <defs>
        <linearGradient id={tier} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#dbeafe" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={edge} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.25" />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#bfdbfe" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0" />
        </radialGradient>
        <filter id={softGlow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={frost} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0" />
          <feComposite in2="SourceGraphic" operator="in" />
          <feBlend in2="SourceGraphic" mode="screen" />
        </filter>
      </defs>

      <ellipse cx="210" cy="290" rx="210" ry="250" fill={`url(#${glow})`} className="glow-pulse" />

      {/* Tronc */}
      <rect x="184" y="440" width="52" height="62" rx="10" fill={`url(#${tier})`} stroke={`url(#${edge})`} strokeWidth="1.5" />

      {/* Étages, du bas vers le haut, pour que chaque étage recouvre le précédent */}
      <g filter={`url(#${frost})`} stroke={`url(#${edge})`} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M210 250 L370 452 Q210 478 50 452 Z" fill={`url(#${tier})`} />
        <path d="M210 170 L330 350 Q210 372 90 350 Z" fill={`url(#${tier})`} />
        <path d="M210 100 L292 252 Q210 270 128 252 Z" fill={`url(#${tier})`} />
        <path d="M210 48 L252 162 Q210 176 168 162 Z" fill={`url(#${tier})`} />
      </g>

      {/* Reflets */}
      <g fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round">
        <path d="M196 92 L176 146" />
        <path d="M176 190 L142 238" />
        <path d="M160 262 L122 330" />
        <path d="M146 352 L92 432" />
      </g>

      {/* Guirlande */}
      <path
        d="M184 150 C 230 170, 170 190, 226 214 S 150 250, 236 276 S 126 312, 262 338 S 100 380, 300 408"
        fill="none"
        stroke="#e0f2fe"
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeDasharray="3 7"
        className="garland"
      />

      {LIGHTS.map((light, i) => (
        <g key={i} className="tree-light" style={{ animationDelay: `${light.delay}s` }}>
          <circle cx={light.x} cy={light.y} r="9" fill="#ffffff" opacity="0.35" filter={`url(#${softGlow})`} />
          <circle cx={light.x} cy={light.y} r="4" fill={i % 3 === 0 ? "#fef9c3" : "#ffffff"} />
        </g>
      ))}

      {/* Étoile */}
      <g className="tree-star" style={{ transformOrigin: "210px 38px" }}>
        <path
          d="M210 10 L217 30 L238 30 L221 42 L228 63 L210 50 L192 63 L199 42 L182 30 L203 30 Z"
          fill="#fef9c3"
          stroke="#ffffff"
          strokeWidth="1"
        />
      </g>

      {/* Sol enneigé */}
      <ellipse cx="210" cy="516" rx="150" ry="16" fill="#ffffff" fillOpacity="0.12" />
      <rect x="150" y="492" width="120" height="34" rx="12" fill={`url(#${tier})`} stroke={`url(#${edge})`} strokeWidth="1.5" />
    </svg>
  );
}
