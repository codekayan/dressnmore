import type { TOrder } from "../orders/orders.types";
import type { TSalesInvoice, TSalesInvoiceItem } from "./sales.types";

function num(s: string | number | undefined | null): number {
  if (s === undefined || s === null) return 0;
  const n = typeof s === "number" ? s : parseFloat(String(s));
  return Number.isFinite(n) ? n : 0;
}

export function mapOrderToSalesInvoice(o: TOrder): TSalesInvoice {
  const items: TSalesInvoiceItem[] = (o.items ?? []).map((it) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const linePrice = num(it.price);
    const unit = qty > 0 ? linePrice / qty : linePrice;
    const disc = num(it.discount_value);
    return {
      id: it.id,
      product_id: it.cloth_id ?? it.id,
      product_code: it.code,
      product_name: it.name ?? it.description ?? undefined,
      quantity: qty,
      unit_price: unit,
      discount: disc,
      total: linePrice,
    };
  });

  return {
    id: o.id,
    invoice_number: String(o.id),
    client_id: o.client_id,
    client_name: o.client?.name ?? "",
    branch_id: o.entity_type === "branch" ? o.entity_id : undefined,
    branch_name: o.branch?.name ?? undefined,
    employee_id: o.employee?.id ?? o.employee_id ?? undefined,
    employee_name: o.employee_name ?? undefined,
    items,
    items_count: items.length,
    total_amount: num(o.total_price),
    total_paid: num(o.paid),
    total_remaining: num(o.remaining),
    discount: num(o.discount_value),
    notes: o.order_notes ?? undefined,
    created_at: o.created_at,
    updated_at: o.updated_at,
  };
}
