import { products } from "@/data/products";

// Каталог для api/pay.php: по нему сервер считает сумму к оплате и проверяет размеры.
// Собирается в статичный файл out/api/catalog.json. Товар без цены оплатить на сайте нельзя.
export const dynamic = "force-static";

export function GET() {
  const catalog: Record<string, { name: string; color: string; price: number; sizes: string[] }> = {};
  for (const p of products) {
    if (p.price) catalog[p.slug] = { name: p.name, color: p.color, price: p.price, sizes: p.sizes };
  }
  return Response.json(catalog);
}
