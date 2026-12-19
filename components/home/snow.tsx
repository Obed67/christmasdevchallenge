const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 2 + ((i * 5) % 4),
  duration: 9 + ((i * 3) % 11),
  delay: -((i * 1.7) % 14),
  opacity: 0.25 + ((i % 5) * 0.1),
}));

export function Snow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className="snowflake absolute top-0 rounded-full bg-cream-50"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
