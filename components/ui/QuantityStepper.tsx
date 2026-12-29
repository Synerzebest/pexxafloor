"use client";

import { Minus, Plus } from "lucide-react";

/** Rounded − / + quantity control (side cart, cart page). Never goes below 1. */
export default function QuantityStepper({
  quantity,
  onChange,
  labels,
}: {
  quantity: number;
  onChange: (next: number) => void;
  labels: { decrease: string; increase: string };
}) {
  const button =
    "grid h-8 w-8 place-items-center rounded-full text-gray-600 transition hover:bg-white hover:text-orange-600 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none";
  return (
    <div className="inline-flex items-center rounded-full bg-gray-100 p-0.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, quantity - 1))}
        disabled={quantity <= 1}
        aria-label={labels.decrease}
        className={button}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums text-gray-900">{quantity}</span>
      <button type="button" onClick={() => onChange(quantity + 1)} aria-label={labels.increase} className={button}>
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
