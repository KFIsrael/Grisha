"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { reachGoal } from "@/components/Analytics";
import { formatPrice } from "@/data/products";
import { site, whatsappLink } from "@/data/site";
import { MAX_QTY, setQty, useCart } from "@/lib/cart";

export type CartProduct = { name: string; color: string; price: number; image: string };

const DELIVERY = [
  { value: "pickup", label: `Самовывоз из бутика, ${site.addressShort}` },
  { value: "moscow", label: "Доставка по Москве" },
  { value: "russia", label: "Доставка по России" },
] as const;

export default function CartView({ catalog }: { catalog: Record<string, CartProduct> }) {
  const cart = useCart();
  const items = cart.filter((i) => catalog[i.slug]);
  const total = items.reduce((s, i) => s + catalog[i.slug].price * i.qty, 0);

  const [delivery, setDelivery] = useState<string>("pickup");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const orderText =
    "Здравствуйте! Хочу заказать:\n" +
    items.map((i) => `${catalog[i.slug].name}, ${catalog[i.slug].color}, размер ${i.size} × ${i.qty}`).join("\n");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await fetch("/api/pay.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ slug, size, qty }) => ({ slug, size, qty })),
          name: f.get("name"),
          phone: f.get("phone"),
          email: f.get("email"),
          delivery,
          address: f.get("address") ?? "",
          comment: f.get("comment") ?? "",
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.formUrl) {
        reachGoal("checkout_card");
        window.location.href = data.formUrl;
        return;
      }
      setError(data?.error || "Оплата картой сейчас недоступна.");
    } catch {
      setError("Не получилось связаться с сервером оплаты.");
    }
    setBusy(false);
  }

  if (items.length === 0) {
    return (
      <div className="cart cart--empty">
        <p>В корзине пока ничего нет.</p>
        <Link href="/catalog" className="btn">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="cart">
      <ul className="cart__list">
        {items.map((i) => {
          const p = catalog[i.slug];
          return (
            <li key={`${i.slug}-${i.size}`} className="cart__item">
              <Link href={`/catalog/${i.slug}`} className="cart__img">
                <img src={p.image} alt={p.name} width={120} height={160} loading="lazy" />
              </Link>
              <div className="cart__info">
                <Link href={`/catalog/${i.slug}`} className="cart__name">
                  {p.name}
                </Link>
                <p className="cart__meta">
                  {p.color} · размер {i.size}
                </p>
                <div className="cart__qty">
                  <button type="button" aria-label="Меньше" onClick={() => setQty(i.slug, i.size, i.qty - 1)}>
                    −
                  </button>
                  <span aria-live="polite">{i.qty}</span>
                  <button
                    type="button"
                    aria-label="Больше"
                    disabled={i.qty >= MAX_QTY}
                    onClick={() => setQty(i.slug, i.size, i.qty + 1)}
                  >
                    +
                  </button>
                  <button type="button" className="cart__remove" onClick={() => setQty(i.slug, i.size, 0)}>
                    Удалить
                  </button>
                </div>
              </div>
              <p className="cart__price">{formatPrice(p.price * i.qty)}</p>
            </li>
          );
        })}
      </ul>

      <form className="cart__form" onSubmit={submit}>
        <p className="cart__total">
          <span className="label">Итого</span>
          <span>{formatPrice(total)}</span>
        </p>

        <label className="field">
          <span>Имя</span>
          <input name="name" required maxLength={80} autoComplete="name" />
        </label>
        <label className="field">
          <span>Телефон</span>
          <input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="+7" />
        </label>
        <label className="field">
          <span>Эл. почта для чека</span>
          <input name="email" type="email" required maxLength={100} autoComplete="email" />
        </label>

        <fieldset className="field">
          <legend>Получение</legend>
          {DELIVERY.map((d) => (
            <label key={d.value} className="field__radio">
              <input
                type="radio"
                name="delivery"
                value={d.value}
                checked={delivery === d.value}
                onChange={() => setDelivery(d.value)}
              />
              {d.label}
            </label>
          ))}
        </fieldset>
        {delivery !== "pickup" && (
          <label className="field">
            <span>Адрес доставки</span>
            <input name="address" required maxLength={200} autoComplete="street-address" />
          </label>
        )}
        <label className="field">
          <span>Комментарий</span>
          <textarea name="comment" rows={2} maxLength={300} />
        </label>

        <label className="field__check">
          <input type="checkbox" required />
          <span>
            Принимаю условия <Link href="/offer">Публичной оферты</Link> и даю{" "}
            <Link href="/consent">согласие на обработку персональных данных</Link>
          </span>
        </label>

        <p className="pdp__note">
          Сейчас вы оплачиваете только вещи. Если выбрана доставка, её стоимость менеджер согласует отдельно. Менеджер
          свяжется с вами после оплаты. Если нужного размера не окажется, вернём деньги полностью.
        </p>

        {error && (
          <p className="cart__error" role="alert">
            {error} Оформите заказ через{" "}
            <a href={whatsappLink(orderText)} target="_blank" rel="noopener">
              WhatsApp
            </a>{" "}
            или позвоните: <a href={`tel:+${site.whatsapp}`}>{site.phone}</a>.
          </p>
        )}

        <button type="submit" className="btn btn--block" disabled={busy}>
          {busy ? "Переходим к оплате…" : `Оплатить картой ${formatPrice(total)}`}
        </button>
        <a href={whatsappLink(orderText)} className="btn btn--ghost btn--block" target="_blank" rel="noopener">
          Заказать через WhatsApp
        </a>
      </form>
    </div>
  );
}
