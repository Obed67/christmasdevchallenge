import { cn } from "@/lib/utils";

/**
 * Sapin de Noël dessiné en caractères, comme dans un éditeur de code.
 * Les guirlandes sont colorées avec les tokens du design system.
 */
const TREE_LINES = [
  "                    ★",
  "                   /\\",
  "                  /  \\",
  "                 / o  \\",
  "                /------\\",
  "               /  *   o \\",
  "              /    o     \\",
  "             /------------\\",
  "            / o    *    o  \\",
  "           /    o     *     \\",
  "          /  *     o     *   \\",
  "         /--------------------\\",
  "        /  o   *    o    *   o \\",
  "       /     o    *    o        \\",
  "      /  *      o     *     o    \\",
  "     /------------------------------\\",
  "    / o   *   o    *    o    *   o  \\",
  "   /    *    o   *    o   *     o    \\",
  "  /  o     *     o    *     o     *   \\",
  " /--------------------------------------\\",
  "                  ||||",
  "                  ||||",
  "               ___||||___",
];

function colorize(line: string, lineIndex: number) {
  return Array.from(line).map((char, charIndex) => {
    const key = `${lineIndex}-${charIndex}`;
    if (char === "★") {
      return (
        <span key={key} className="tree-star text-orange-300">
          {char}
        </span>
      );
    }
    if (char === "o" || char === "*") {
      const palette = ["text-orange-500", "text-orange-300", "text-cream-50"];
      const color = palette[(lineIndex + charIndex) % palette.length];
      return (
        <span
          key={key}
          className={cn("tree-light", color)}
          style={{ animationDelay: `${((lineIndex * 7 + charIndex * 3) % 12) * 0.25}s` }}
        >
          {char === "o" ? "●" : "·"}
        </span>
      );
    }
    if (char === "|") {
      return (
        <span key={key} className="text-tan-300">
          {char}
        </span>
      );
    }
    if (char === "_") {
      return (
        <span key={key} className="text-orange-100">
          {char}
        </span>
      );
    }
    return (
      <span key={key} className="text-cream-50/75">
        {char}
      </span>
    );
  });
}

export function CodeTree({ className }: { className?: string }) {
  return (
    <pre
      aria-hidden
      className={cn(
        "m-0 select-none font-mono text-[0.62rem] leading-[1.15] sm:text-[0.8rem] md:text-[0.9rem] lg:text-[1rem]",
        className,
      )}
    >
      {TREE_LINES.map((line, index) => (
        <span key={index} className="block whitespace-pre">
          {colorize(line, index)}
        </span>
      ))}
    </pre>
  );
}
