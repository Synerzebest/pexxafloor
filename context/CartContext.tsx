"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import type { PackProduct } from "@/types/PackProductType";

type ProductItem = {
  type: "product";
  product_id: string;
  quantity: number;
  name?: string;
  price?: number;
  image?: string;
  reference?: string | null;
  product?: {
    name: string;
    price: number;
    image?: string;
    reference?: string | null;
  };
};

type PackItem = {
  type: "pack";
  id: string;
  /** Catalog names, stored on the order at payment */
  names?: { fr?: string | null; nl?: string | null; en?: string | null };
  pack_id?: string;
  slug: string;
  surface: number;
  pasDePose: number;
  tuyauType: "PERT" | "PERT-AL-PERT";
  typeAgrafe: 40 | 60;
  typeIsolation: 0 | 15 | 30;
  calepinage: boolean;
  quantities: Record<string, number>; 
  selectedOptions?: Record<string, boolean>;
  products: PackProduct[];
  total: number; 
  quantity: number;
  createdAt?: string; 
};

type CartItem = ProductItem | PackItem;
export type { PackItem, ProductItem, CartItem }


type CartContextType = {
  items: CartItem[];
  /** true once the cart has been read from localStorage (avoids flashing / overwriting an empty cart) */
  hydrated: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: string) => void;
  /** Puts a removed line back where it was ("Undo"), unchanged */
  restoreItem: (item: CartItem, index: number) => void;
  updateQuantity: (id: string, newQty: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Charger le panier depuis localstorage
  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      } catch (e) {
        console.error("Erreur parse panier :", e);
      }
    }
    setHydrated(true);
  }, []);

  // Sauvegarder à chaque modification — seulement après le chargement initial,
  // sinon le panier vide de départ écrase celui enregistré (rafraîchissement, StrictMode)
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items, hydrated]);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);

  const addToCart = (item: CartItem) => {
    setItems((prev) => {
      // Produit simple
      if (item.type === "product") {
        const existing = prev.find(
          (i) => i.type === "product" && i.product_id === item.product_id
        );
        if (existing) {
          return prev.map((i) =>
            i.type === "product" && i.product_id === item.product_id
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          );
        }
        return [...prev, item];
      }
  
      // Pack
      if (item.type === "pack") {
        const samePack = prev.find((i) => i.type === "pack" && i.id === item.id);

        if (samePack) {
          return prev.map((i) =>
            i.type === "pack" && i.id === item.id
              ? { ...item, quantity: item.quantity || i.quantity || 1 }
              : i
          );
        }

        const existing = prev.find(
          (i) =>
            i.type === "pack" &&
            i.slug === item.slug &&
            i.surface === item.surface &&
            i.pasDePose === item.pasDePose
        );
  
        if (existing) {
          return prev.map((i) =>
            i.type === "pack" &&
            i.slug === item.slug &&
            i.surface === item.surface &&
            i.pasDePose === item.pasDePose
              ? { ...i, quantity: i.quantity + (item.quantity || 1) }
              : i
          );
        }
  
        // S’il n’existe pas, on lui génère un id
        return [
          ...prev,
          { ...item, id: `pack-${item.slug}-${uuidv4()}`, quantity: 1 },
        ];
      }
  
      return prev;
    });
  
  };  

  const removeFromCart = (id: string) => {
    setItems((prev) => prev.filter((i) => i.type === "product" ? i.product_id !== id : i.id !== id));
  }

  const restoreItem = (item: CartItem, index: number) => {
    setItems((prev) => {
      const key = item.type === "product" ? item.product_id : item.id;
      if (prev.some((i) => (i.type === "product" ? i.product_id : i.id) === key)) return prev;
      const next = [...prev];
      next.splice(Math.min(Math.max(index, 0), next.length), 0, item);
      return next;
    });
  };

  const updateQuantity = (id: string, newQty: number) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.type === "product" && i.product_id === id) {
          return { ...i, quantity: newQty };
        }
        if (i.type === "pack" && i.id === id) {
          return { ...i, quantity: newQty };
        }
        return i;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem('cart')
  }

  return (
    <CartContext.Provider value={{ items, hydrated, isOpen, openCart, closeCart, addToCart, removeFromCart, restoreItem, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
