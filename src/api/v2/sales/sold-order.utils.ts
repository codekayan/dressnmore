/**
 * Build POST /orders body for sold invoices (StoreOrderRequest).
 * `items[*].type: "buy"`, `delivery_date` as Y-m-d.
 * Backend expects `visit_datetime`; we send `Y-m-d 00:00:00` derived from delivery date.
 */
import type {
  TCreateOrderRequest,
  TCreateOrderWithNewClientRequest,
} from "../orders/orders.types";
import type { TCreateClientRequest } from "../clients/clients.types";
import type { TEntity } from "@/lib/types/entity.types";
import { visitDatetimeFromDeliveryYmd } from "../orders/order-create.utils";

export type SoldOrderLineInput = {
  cloth_id: number;
  quantity: number;
  unit_price: number;
  discount?: number;
};

export { visitDatetimeFromDeliveryYmd } from "../orders/order-create.utils";

/** Split payment across lines proportionally to line totals (after line discount, before order discount). */
function allocatePaidPerLine(
  lineTotals: number[],
  paymentAmount: number,
  finalTotalAfterOrderDiscount: number
): number[] {
  const n = lineTotals.length;
  if (n === 0) return [];
  const subtotal = lineTotals.reduce((a, b) => a + b, 0);
  if (subtotal <= 0) return lineTotals.map(() => 0);
  const cap = Math.min(Math.max(0, paymentAmount), finalTotalAfterOrderDiscount);
  let remaining = cap;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i === n - 1) {
      out.push(Math.min(remaining, lineTotals[i]));
    } else {
      const share = Math.round((lineTotals[i] / subtotal) * cap * 100) / 100;
      const p = Math.min(share, lineTotals[i], remaining);
      out.push(p);
      remaining -= p;
    }
  }
  return out;
}

type BuildSoldOrderBase = {
  employee_id?: number;
  entity_type: TEntity;
  entity_id: number;
  /** Delivery date Y-m-d (required for sold orders). */
  delivery_date_ymd: string;
  order_notes?: string;
  order_discount_fixed?: number;
  payment_amount: number;
  items: SoldOrderLineInput[];
};

export type BuildSoldOrderParams =
  | (BuildSoldOrderBase & { existing_client: true; client_id: number })
  | (BuildSoldOrderBase & {
      existing_client: false;
      client: TCreateClientRequest;
    });

/** Build sold order payload: line `price` is unit price; line discount as fixed type when present. */
export function buildCreateSoldOrderRequest(
  p: BuildSoldOrderParams
): TCreateOrderRequest | TCreateOrderWithNewClientRequest {
  const lineTotals = p.items.map((i) =>
    Math.max(0, i.quantity * i.unit_price - (i.discount ?? 0))
  );
  const subtotal = lineTotals.reduce((a, b) => a + b, 0);
  const orderDisc = Math.max(0, p.order_discount_fixed ?? 0);
  const finalTotal = Math.max(0, subtotal - orderDisc);
  const paidPerLine = allocatePaidPerLine(
    lineTotals,
    p.payment_amount ?? 0,
    finalTotal
  );

  const orderItems = p.items.map((i, idx) => {
    const lineDisc = i.discount ?? 0;
    const hasLineDisc = lineDisc > 0;
    return {
      cloth_id: i.cloth_id,
      price: i.unit_price,
      quantity: i.quantity,
      paid: paidPerLine[idx] ?? 0,
      type: "buy" as const,
      ...(hasLineDisc
        ? { discount_type: "fixed" as const, discount_value: lineDisc }
        : {}),
    };
  });

  const hasOrderDisc = orderDisc > 0;

  const shared = {
    process_type: "sold" as const,
    ...(p.employee_id ? { employee_id: p.employee_id } : {}),
    entity_type: p.entity_type,
    entity_id: p.entity_id,
    delivery_date: p.delivery_date_ymd,
    visit_datetime: visitDatetimeFromDeliveryYmd(p.delivery_date_ymd),
    ...(p.order_notes?.trim() ? { order_notes: p.order_notes.trim() } : {}),
    ...(hasOrderDisc
      ? { discount_type: "fixed" as const, discount_value: orderDisc }
      : {}),
    items: orderItems,
  };

  if (p.existing_client) {
    return {
      ...shared,
      existing_client: true,
      client_id: p.client_id,
    };
  }

  return {
    ...shared,
    existing_client: false,
    client: p.client,
  };
}
