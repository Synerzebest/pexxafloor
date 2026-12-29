"use client";

import { AnimatePresence } from "framer-motion";
import CartItem from "./CartItem";

export default function CartList({
  items,
  updateQuantity,
  onRemove,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  items: any[];
  updateQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
}) {
  return (
    <ul className="divide-y divide-gray-100">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <CartItem
            key={item.type === "product" ? item.product_id : item.id}
            item={item}
            updateQuantity={updateQuantity}
            onRemove={onRemove}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}
