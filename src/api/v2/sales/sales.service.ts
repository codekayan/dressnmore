/**
 * Sales module — POST/GET `/orders` with `process_type: "sold"`.
 * Create: `items[*].type: "buy"`, `delivery_date` as Y-m-d; no order-level visit/days/occasion.
 * Existing client: `existing_client: true` + `client_id`; new: `existing_client: false` + `client`.
 * Each `cloth_id` once per order (backend StoreOrderRequest / SoldOrderStoreService).
 */
import type { TPaginationResponse } from "@/api/api-common.types";
import {
  createOrder,
  getOrders,
  getOrderDetails,
  addOrderPayment,
  updateOrder,
} from "@/api/v2/orders/orders.service";
import type {
  TCreateOrderRequest,
  TCreateOrderWithNewClientRequest,
  TUpdateOrderRequest,
} from "@/api/v2/orders/orders.types";
import { format } from "date-fns";
import { buildCreateSoldOrderRequest } from "./sold-order.utils";
import { mapOrderToSalesInvoice } from "./sales-order.mapper";
import type {
  TSalesInvoice,
  TCreateSalesInvoiceRequest,
  TGetSalesInvoicesParams,
  TSalesReportSummary,
  TGetSalesReportParams,
} from "./sales.types";

function num(s: string | number | undefined | null): number {
  if (s === undefined || s === null) return 0;
  const n = typeof s === "number" ? s : parseFloat(String(s));
  return Number.isFinite(n) ? n : 0;
}

function toYmd(d: string | undefined): string {
  if (!d?.trim()) return format(new Date(), "yyyy-MM-dd");
  const part = d.trim().split("T")[0].split(" ")[0];
  return /^\d{4}-\d{2}-\d{2}$/.test(part) ? part : format(new Date(), "yyyy-MM-dd");
}

export async function getSalesInvoices(
  params?: TGetSalesInvoicesParams
): Promise<TPaginationResponse<TSalesInvoice> | null> {
  const page = params?.page ?? 1;
  const per_page = params?.per_page ?? 15;
  const res = await getOrders(page, per_page, {
    process_type: "sold",
    branch_id: params?.branch_id,
    client_id: params?.client_id,
    employee_id: params?.employee_id,
    date_from: params?.date_from,
    date_to: params?.date_to,
  });
  if (!res) return null;
  return {
    data: res.data.map(mapOrderToSalesInvoice),
    current_page: res.current_page,
    total: res.total,
    total_pages: res.total_pages,
  };
}

export async function getSalesInvoiceById(
  id: number
): Promise<TSalesInvoice | null> {
  const order = await getOrderDetails(id);
  if (!order) return null;
  // List is filtered by process_type=sold; detail GET may omit process_type or return mixed order_type/items.
  return mapOrderToSalesInvoice(order);
}

export async function createSalesInvoice(
  body: TCreateSalesInvoiceRequest
): Promise<TSalesInvoice | null> {
  if (!body.branch_id) {
    throw new Error("يجب اختيار الفرع لإنشاء طلب بيع");
  }
  const deliveryYmd = toYmd(body.delivery_date);
  const clothIds = body.items.map((i) => i.product_id);
  if (new Set(clothIds).size !== clothIds.length) {
    throw new Error("لا يمكن تكرار نفس القطعة في طلب البيع الواحد");
  }

  const lineItems = body.items.map((i) => ({
    cloth_id: i.product_id,
    quantity: i.quantity,
    unit_price: i.unit_price,
    discount: i.discount,
  }));

  const baseParams = {
    employee_id: body.employee_id,
    entity_type: "branch" as const,
    entity_id: body.branch_id,
    delivery_date_ymd: deliveryYmd,
    order_notes: body.notes,
    order_discount_fixed: body.discount,
    payment_amount: body.payment_amount ?? body.paid ?? 0,
    items: lineItems,
  };

  let payload: TCreateOrderRequest | TCreateOrderWithNewClientRequest;
  if (body.existing_client === false) {
    if (!body.client) {
      throw new Error("بيانات العميل الجديد مطلوبة");
    }
    payload = buildCreateSoldOrderRequest({
      ...baseParams,
      existing_client: false,
      client: body.client,
    });
  } else {
    if (!("client_id" in body) || body.client_id == null) {
      throw new Error("يجب اختيار العميل");
    }
    payload = buildCreateSoldOrderRequest({
      ...baseParams,
      existing_client: true,
      client_id: body.client_id,
    });
  }

  const order = await createOrder(payload);
  if (!order) return null;
  return mapOrderToSalesInvoice(order);
}

export async function updateSalesInvoice(
  id: number,
  body: Partial<TCreateSalesInvoiceRequest>
): Promise<TSalesInvoice | null> {
  const current = await getOrderDetails(id);
  if (!current) return null;

  const deliveryRaw =
    current.delivery_date?.split("T")[0]?.split(" ")[0] ??
    format(new Date(), "yyyy-MM-dd");
  const deliveryDt = `${deliveryRaw} 00:00:00`;
  const visitDt = current.visit_datetime?.trim() || deliveryDt;

  const itemsSource =
    body.items ??
    (current.items ?? []).map((it) => ({
      product_id: it.cloth_id ?? it.id,
      quantity: Math.max(1, Number(it.quantity) || 1),
      unit_price: num(it.price),
      discount: num(it.discount_value),
    }));

  const bodyClientId = (body as { client_id?: number }).client_id;

  const updatePayload: TUpdateOrderRequest = {
    client_id: bodyClientId ?? current.client_id,
    entity_type: "branch",
    entity_id: body.branch_id ?? current.entity_id,
    paid: body.paid ?? num(current.paid),
    visit_datetime: visitDt,
    order_notes: body.notes ?? current.order_notes ?? "",
    ...(body.discount != null && body.discount > 0
      ? { discount_type: "fixed", discount_value: body.discount }
      : current.discount_type && current.discount_type !== "none"
        ? {
            discount_type: current.discount_type,
            discount_value: num(current.discount_value),
          }
        : {}),
    items: itemsSource.map((i) => {
      const lineDisc = i.discount ?? 0;
      return {
        cloth_id: i.product_id,
        price: i.unit_price,
        type: "buy" as const,
        days_of_rent: 0,
        occasion_datetime: visitDt,
        delivery_date: deliveryDt,
        ...(lineDisc > 0
          ? { discount_type: "fixed" as const, discount_value: lineDisc }
          : {}),
      };
    }),
  };

  const updated = await updateOrder(id, updatePayload);
  if (!updated) return null;
  return mapOrderToSalesInvoice(updated);
}

export async function addPaymentToSalesInvoice(
  invoiceId: number,
  amount: number,
  paymentMethod: "cash" | "bank_transfer" | "check",
  notes?: string
): Promise<TSalesInvoice | null> {
  const order = await addOrderPayment(invoiceId, {
    amount,
    payment_method: paymentMethod,
    notes: notes ?? undefined,
  });
  if (!order) return null;
  return mapOrderToSalesInvoice(order);
}

export async function getSalesReportSummary(
  params?: TGetSalesReportParams
): Promise<TSalesReportSummary | null> {
  const perPage = 100;
  let page = 1;
  let totalSales = 0;
  let totalCount = 0;
  let totalPages = 1;

  const listFilters = {
    process_type: "sold" as const,
    branch_id: params?.branch_id,
    employee_id: params?.employee_id,
    date_from: params?.date_from,
    date_to: params?.date_to,
  };

  while (page <= totalPages && page <= 100) {
    const res = await getOrders(page, perPage, listFilters);
    if (!res?.data) break;
    totalPages = res.total_pages;
    totalCount = res.total;
    for (const o of res.data) {
      totalSales += num(o.total_price);
    }
    if (page >= totalPages) break;
    page += 1;
  }

  return {
    total_sales: totalSales,
    invoices_count: totalCount,
    average_invoice_value:
      totalCount > 0 ? Math.round((totalSales / totalCount) * 100) / 100 : 0,
  };
}
