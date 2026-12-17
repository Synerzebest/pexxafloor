"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePriceDisplay } from "@/hooks/usePriceDisplay";

const DIGIT_HEIGHT = 28; // px, one line of text-lg (leading-7)
const LOOPS = 4; // each reel holds 0-9 four times, so it can spin forward before settling
const REEL = Array.from({ length: LOOPS * 10 }, (_, i) => i % 10);
// Shape shown before the first price is known; its digits spin, so the value never shows
const PLACEHOLDER_EXCL_VAT = 1888.88;

type Props = {
  /** Amount excluding VAT; null while no price is known yet */
  exclVat: number | null;
  /** Price being (re)calculated: the reels spin */
  loading: boolean;
  /** Amount incl. VAT in cents when it is not "HTVA × 1.21" (a pack: sum of its TVAC lines) */
  inclVatCents?: number | null;
  className?: string;
  labelClassName?: string;
};

/**
 * Price shown like a combination lock: digit reels spin while the price is calculated,
 * then settle one after the other on the right digits. Same HTVA/TVAC rule as <Price>.
 */
export function RollingPrice({
  exclVat,
  loading,
  inclVatCents,
  className = "text-lg font-semibold text-orange-600",
  labelClassName = "text-sm font-medium text-gray-600",
}: Props) {
  const { amount, formatRaw, label, ready } = usePriceDisplay();
  const reduceMotion = useReducedMotion();
  const hasValue = exclVat !== null;
  const text = formatRaw(
    hasValue ? amount(exclVat, 1, inclVatCents ?? undefined) : amount(PLACEHOLDER_EXCL_VAT)
  );
  // Reels only spin before the first price is known. A recalculation keeps the current price
  // (dimmed) and then rolls just the digits that change, like turning a lock by a notch.
  const spinning = !hasValue;
  const refreshing = loading && hasValue;

  if (reduceMotion) {
    return (
      <span className={`tabular-nums ${className} ${spinning || loading ? "animate-pulse" : ""}`}>
        {hasValue ? text : "…"} <span className={labelClassName}>{label}</span>
      </span>
    );
  }

  const chars = Array.from(text);
  const digitCount = chars.filter((char) => /\d/.test(char)).length;
  let digitIndex = 0;

  return (
    <span
      className={`inline-flex items-baseline tabular-nums transition-opacity duration-300 ${!ready ? "opacity-0" : refreshing ? "opacity-50" : "opacity-100"} ${className}`}
      role="status"
      aria-live="polite"
      aria-busy={spinning || refreshing}
    >
      <span className="sr-only">{hasValue && !spinning ? `${text} ${label}` : "…"}</span>
      <span className="inline-flex items-baseline" aria-hidden="true">
        {chars.map((char, position) => {
          // Keyed from the right, so reels keep their place when the price gains a digit
          const key = chars.length - position;
          if (!/\d/.test(char)) {
            return (
              <span key={key} className="whitespace-pre" style={{ lineHeight: `${DIGIT_HEIGHT}px` }}>
                {char}
              </span>
            );
          }
          const order = digitIndex++;
          return (
            <DigitReel
              key={key}
              digit={Number(char)}
              spinning={spinning}
              // Left to right, like opening a lock
              settleDelay={order * 0.12}
              spinDuration={0.45 + ((digitCount - order) % 3) * 0.08}
            />
          );
        })}
      </span>
      <span className={`ml-1 ${labelClassName}`} aria-hidden="true">
        {label}
      </span>
    </span>
  );
}

function DigitReel({
  digit,
  spinning,
  settleDelay,
  spinDuration,
}: {
  digit: number;
  spinning: boolean;
  settleDelay: number;
  spinDuration: number;
}) {
  // Settle in the third loop: from any spinning position the reel keeps rolling forward
  const settledY = -(20 + digit) * DIGIT_HEIGHT;

  return (
    // No overflow on this box: an overflow-hidden inline-block takes its bottom edge as baseline,
    // which put the digits out of line with the comma and the €. The invisible "0" gives the
    // reel the real text baseline and width; clipping happens in the inner layer.
    <span className="relative inline-block" style={{ height: DIGIT_HEIGHT, lineHeight: `${DIGIT_HEIGHT}px` }}>
      <span className="invisible">0</span>
      <span className="absolute inset-0 overflow-hidden">
        <motion.span
          className="absolute inset-x-0 top-0 flex flex-col items-center"
          // A reel added later (999 -> 1 000) rolls in from 0; unchanged digits keep their y and stay still
          initial={{ y: -20 * DIGIT_HEIGHT }}
          animate={spinning ? { y: [0, -10 * DIGIT_HEIGHT] } : { y: settledY }}
          transition={
            spinning
              ? { duration: spinDuration, repeat: Infinity, ease: "linear" }
              : { type: "spring", stiffness: 60, damping: 13, mass: 0.9, delay: settleDelay }
          }
        >
          {REEL.map((value, i) => (
            <span key={i} className="block text-center" style={{ height: DIGIT_HEIGHT, lineHeight: `${DIGIT_HEIGHT}px` }}>
              {value}
            </span>
          ))}
        </motion.span>
        {/* Soft fade at the top and bottom, like the window of a lock */}
        <span className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-b from-white to-transparent" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-t from-white to-transparent" />
      </span>
    </span>
  );
}
