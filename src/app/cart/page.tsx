import type { Metadata } from "next";
import { img, products } from "@/data/products";
import CartView, { type CartProduct } from "./CartView";

export const metadata: Metadata = {
  title: "Корзина",
  robots: { index: false },
};

export default function CartPage() {
  // Только то, что нужно для показа. Сумму к оплате всё равно пересчитывает сервер.
  const catalog: Record<string, CartProduct> = {};
  for (const p of products) {
    if (p.price) catalog[p.slug] = { name: p.name, color: p.color, price: p.price, image: img(p.slug, 1) };
  }
  return (
    <>
      <header className="page-head">
        <h1 className="page-head__title">Корзина</h1>
      </header>
      <CartView catalog={catalog} />
    </>
  );
}
