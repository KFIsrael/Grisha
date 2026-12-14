import type { Metadata } from "next";
import { Suspense } from "react";
import OrderStatus from "./OrderStatus";

export const metadata: Metadata = {
  title: "Статус оплаты",
  robots: { index: false },
};

// Сюда банк возвращает покупателя после оплаты: /order/?orderId=...
export default function OrderPage() {
  return (
    <>
      <header className="page-head">
        <h1 className="page-head__title">Заказ</h1>
      </header>
      <Suspense>
        <OrderStatus />
      </Suspense>
    </>
  );
}
