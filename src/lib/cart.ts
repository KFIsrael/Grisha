"use client";

// Корзина живёт в браузере покупателя (localStorage). Цены отсюда на сервер не уходят:
// сумму к оплате считает api/pay.php по каталогу api/catalog.json.

import { useSyncExternalStore } from "react";

export type CartItem = { slug: string; size: string; qty: number };

const KEY = "grisha-cart";
const EVENT = "grisha-cart";
export const MAX_QTY = 5;

let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(raw)
      ? raw.filter(
          (i): i is CartItem =>
            i && typeof i.slug === "string" && typeof i.size === "string" && Number.isInteger(i.qty) && i.qty > 0,
        )
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(items: CartItem[]) {
  cache = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // приватный режим Safari и т. п.: корзина живёт до перезагрузки страницы
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useCartCount(): number {
  return useCart().reduce((n, i) => n + i.qty, 0);
}

export function addToCart(slug: string, size: string) {
  const items = read();
  const found = items.find((i) => i.slug === slug && i.size === size);
  write(
    found
      ? items.map((i) => (i === found ? { ...i, qty: Math.min(MAX_QTY, i.qty + 1) } : i))
      : [...items, { slug, size, qty: 1 }],
  );
}

export function setQty(slug: string, size: string, qty: number) {
  const items = read();
  write(
    qty <= 0
      ? items.filter((i) => !(i.slug === slug && i.size === size))
      : items.map((i) => (i.slug === slug && i.size === size ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)),
  );
}

export function clearCart() {
  write([]);
}
