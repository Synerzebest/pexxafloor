"use client";

import { Price } from "@/components/ui/Price";
import Image from "next/image";
import { useTranslations } from "next-intl";

type Option = {
  id: string;
  description: string;
  price: number;
  image?: string;
};

type Props = {
  options: Option[];
  selectedOptions: Record<string, boolean>;
  setSelectedOptions: React.Dispatch<
    React.SetStateAction<Record<string, boolean>>
  >;
  quantities: Record<string, number>;
  setQuantities: React.Dispatch<React.SetStateAction<Record<string, number>>>;
};

const MAX_OPTION_QUANTITY = 999;

export function PackOptions({
  options,
  selectedOptions,
  setSelectedOptions,
  quantities,
  setQuantities,
}: Props) {
  const t = useTranslations('PackOptions');
  if (options.length === 0) return null;
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-100">
      <h2 className="font-semibold text-xl mb-4 text-gray-800 border-b pb-3">
        {t('title')}
      </h2>

      <div className="flex flex-col gap-3">
        {options.map((opt) => {
          const checked = selectedOptions[opt.id] || false;
          const quantity = Math.max(1, Number(quantities[opt.id]) || 1);
          const setQuantity = (value: number) =>
            setQuantities((prev) => ({
              ...prev,
              [opt.id]: Math.min(MAX_OPTION_QUANTITY, Math.max(1, Math.floor(value) || 1)),
            }));

          return (
            <label
              key={opt.id}
              className={`flex items-center justify-between gap-4 border rounded-xl px-4 py-3 cursor-pointer transition duration-300 ${
                checked
                  ? "border-orange-500 bg-orange-50"
                  : "border-gray-200 hover:border-orange-400 hover:bg-gray-50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
                  <Image
                    src={opt.image || "/images/box.png"}
                    alt={opt.description}
                    fill
                    sizes="48px"
                    className="object-contain p-1"
                  />
                </div>
  
                <div className="min-w-0">
                  <span className="block min-w-0 text-sm font-medium text-gray-800">
                    {opt.description}
                  </span>
                  <Price exclVat={opt.price} quantity={checked ? quantity : 1} prefix="+ " className="block text-sm font-bold text-gray-700" />
                </div>
              </div>

              {/* Quantity of a selected option (1 by default); clicks here must not toggle the checkbox */}
              {checked && (
                <div
                  className="flex shrink-0 items-center rounded-lg border border-gray-300 bg-white"
                  onClick={(e) => e.preventDefault()}
                >
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label={t("decrease")}
                    className="grid h-8 w-8 place-items-center text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_OPTION_QUANTITY}
                    value={quantity}
                    aria-label={t("quantity")}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    onFocus={(e) => e.target.select()}
                    className="h-8 w-11 border-x border-gray-200 text-center text-sm font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    disabled={quantity >= MAX_OPTION_QUANTITY}
                    aria-label={t("increase")}
                    className="grid h-8 w-8 place-items-center text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              )}

              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  setSelectedOptions((prev) => ({
                    ...prev,
                    [opt.id]: e.target.checked,
                  }));
                  // Each new selection starts at quantity 1
                  if (e.target.checked) setQuantity(1);
                }}
                className="h-5 w-5 shrink-0 accent-orange-600"
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}
