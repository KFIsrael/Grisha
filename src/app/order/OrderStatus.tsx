"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { reachGoal } from "@/components/Analytics";
import { formatPrice } from "@/data/products";
import { site, whatsappLink } from "@/data/site";
import { clearCart } from "@/lib/cart";

type Status = { state: "loading" } | { state: "paid"; orderNumber: string; amount: number } | { state: "unpaid" } | { state: "error" };

export default function OrderStatus() {
  const orderId = useSearchParams().get("orderId");
  const [status, setStatus] = useState<Status>({ state: "loading" });

  useEffect(() => {
    if (!orderId) {
      setStatus({ state: "error" });
      return;
    }
    fetch(`/api/status.php?orderId=${encodeURIComponent(orderId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.paid) {
          clearCart();
          reachGoal("paid_card");
          setStatus({ state: "paid", orderNumber: String(d.orderNumber), amount: Number(d.amount) / 100 });
        } else if (d && d.paid === false) {
          setStatus({ state: "unpaid" });
        } else {
          setStatus({ state: "error" });
        }
      })
      .catch(() => setStatus({ state: "error" }));
  }, [orderId]);

  const contacts = (
    <>
      Телефон: <a href={`tel:+${site.whatsapp}`}>{site.phone}</a>,{" "}
      <a href={whatsappLink()} target="_blank" rel="noopener">
        WhatsApp
      </a>
      .
    </>
  );

  return (
    <div className="cart cart--status">
      {status.state === "loading" && <p>Проверяем оплату…</p>}
      {status.state === "paid" && (
        <>
          <p>
            Спасибо! Заказ {status.orderNumber} на {formatPrice(status.amount)} оплачен. Чек придёт на почту.
          </p>
          <p>Менеджер свяжется с вами, чтобы договориться о получении. {contacts}</p>
          <Link href="/catalog" className="btn">
            Вернуться в каталог
          </Link>
        </>
      )}
      {status.state === "unpaid" && (
        <>
          <p>Оплата не прошла. Деньги не списаны, корзина сохранена.</p>
          <Link href="/cart" className="btn">
            Попробовать ещё раз
          </Link>
          <p className="pdp__note">Если что-то пошло не так, напишите нам. {contacts}</p>
        </>
      )}
      {status.state === "error" && (
        <p>Не получилось проверить оплату. Напишите нам, и мы проверим заказ вручную. {contacts}</p>
      )}
    </div>
  );
}
