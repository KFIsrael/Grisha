"use client";

import Link from "next/link";
import { useState } from "react";
import { reachGoal } from "@/components/Analytics";
import { addToCart, useCart } from "@/lib/cart";
import { site, whatsappLink } from "@/data/site";

export default function ProductActions({
  slug,
  name,
  color,
  sizes,
  canBuy,
}: {
  slug: string;
  name: string;
  color: string;
  sizes: string[];
  canBuy: boolean; // есть цена и размеры: товар можно оплатить на сайте
}) {
  const single = sizes.length === 1;
  const [size, setSize] = useState<string | null>(single ? sizes[0] : null);
  const [copied, setCopied] = useState(false);
  const [needSize, setNeedSize] = useState(false);
  const cart = useCart();
  const inCart = !!size && cart.some((i) => i.slug === slug && i.size === size);

  const add = () => {
    if (!size) {
      setNeedSize(true);
      return;
    }
    addToCart(slug, size);
    reachGoal("add_to_cart");
  };

  const message =
    `Здравствуйте! Хочу заказать: ${name}, ${color.toLowerCase()}` +
    (size ? `, размер ${size}` : "") +
    `.`;

  // В Telegram нельзя передать текст по ссылке на номер: копируем заказ в буфер, чат открывается сам.
  const copyForTelegram = () => {
    reachGoal("order_telegram");
    navigator.clipboard?.writeText(message).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };

  return (
    <>
      {sizes.length > 0 ? (
        <div className="sizes">
          <div className="sizes__head">
            <span className="label">Размер</span>
            {size && !single && <span className="label" style={{ color: "var(--ink)" }}>{size}</span>}
          </div>
          <div className="sizes__list" role="group" aria-label="Выбор размера">
            {sizes.map((s) => (
              <button
                key={s}
                aria-pressed={size === s}
                onClick={() => {
                  setSize(size === s ? (single ? s : null) : s);
                  setNeedSize(false);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="pdp__note">Размеры и наличие уточните у менеджера — ответим и подберём ваш размер.</p>
      )}

      <div className="pdp__actions">
        {canBuy &&
          (inCart ? (
            <Link href="/cart" className="btn btn--block">
              В корзине — оформить заказ
            </Link>
          ) : (
            <button type="button" className="btn btn--block" onClick={add}>
              Добавить в корзину
            </button>
          ))}
        {needSize && (
          <p className="pdp__note" role="alert">
            Выберите размер.
          </p>
        )}
        <a
          href={whatsappLink(message)}
          className={canBuy ? "btn btn--ghost btn--block" : "btn btn--block"}
          target="_blank"
          rel="noopener"
          onClick={() => reachGoal("order_whatsapp")}
        >
          {size ? "Заказать в WhatsApp" : "Написать в WhatsApp"}
        </a>
        <div className="pdp__alt">
          <a href={site.telegramManager} className="btn btn--ghost" target="_blank" rel="noopener" onClick={copyForTelegram}>
            Telegram
          </a>
          <a href={`tel:+${site.whatsapp}`} className="btn btn--ghost" onClick={() => reachGoal("order_call")}>
            Позвонить
          </a>
        </div>
        {copied && (
          <p className="pdp__note" role="status">
            Текст заказа скопирован — вставьте его в чат Telegram.
          </p>
        )}
      </div>

      <p className="pdp__note">
        {canBuy
          ? "Оплатить картой можно на сайте или по ссылке от менеджера. "
          : "Менеджер подтвердит наличие и пришлёт ссылку на оплату. "}
        Телефон: {site.phone}, {site.hours.toLowerCase()}.
      </p>
    </>
  );
}
