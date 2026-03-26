/** Mock tailoring data until a real API exists */

import type {
  TTailoringInvoice,
  TTailoringOrder,
  TCreateTailoringInvoiceRequest,
  TUpdateTailoringOrderRequest,
  TGetTailoringInvoicesParams,
  TGetTailoringOrdersParams,
  TTailoringReportSummary,
} from "./tailoring.types";
import type { TPaginationResponse } from "@/api/api-common.types";

let nextInvoiceId = 50;
let nextOrderId = 100;

const mockInvoices: TTailoringInvoice[] = [
  {
    id: 1,
    invoice_number: "T-2025-001",
    client_id: 1,
    client_name: "أحمد محمد علي",
    piece_type: "بدلة رجالي",
    delivery_date: "2025-04-01",
    status: "in_progress",
    price: 2500,
    deposit: 500,
    created_at: "2025-03-10T10:00:00Z",
    updated_at: "2025-03-15T14:00:00Z",
  },
  {
    id: 2,
    invoice_number: "T-2025-002",
    client_id: 2,
    client_name: "فاطمة حسن",
    piece_type: "فستان سهرة",
    delivery_date: "2025-04-15",
    status: "ready_for_trial",
    price: 3500,
    deposit: 1000,
    created_at: "2025-03-12T09:00:00Z",
    updated_at: "2025-03-18T11:00:00Z",
  },
  {
    id: 3,
    invoice_number: "T-2025-003",
    client_id: 3,
    client_name: "خالد عبدالله",
    piece_type: "جاكيت",
    delivery_date: "2025-03-25",
    status: "delivered",
    price: 1200,
    deposit: 300,
    created_at: "2025-03-05T08:00:00Z",
    updated_at: "2025-03-22T16:00:00Z",
  },
];

const mockOrders: TTailoringOrder[] = [
  {
    id: 1,
    invoice_id: 1,
    invoice_number: "T-2025-001",
    client_id: 1,
    client_name: "أحمد محمد علي",
    piece_type: "بدلة رجالي",
    delivery_date: "2025-04-01",
    status: "in_progress",
    measurements: { chest: 102, waist: 88, shoulder: 46 },
    fabric: "صوف إيطالي",
    notes: "تفصيل كلاسيكي",
    created_at: "2025-03-10T10:00:00Z",
    updated_at: "2025-03-15T14:00:00Z",
  },
  {
    id: 2,
    invoice_id: 2,
    invoice_number: "T-2025-002",
    client_id: 2,
    client_name: "فاطمة حسن",
    piece_type: "فستان سهرة",
    delivery_date: "2025-04-15",
    status: "ready_for_trial",
    measurements: { bust: 92, waist: 72, hip: 98 },
    fabric: "ساتان حرير",
    notes: "أزرار خلفية",
    created_at: "2025-03-12T09:00:00Z",
    updated_at: "2025-03-18T11:00:00Z",
  },
  {
    id: 3,
    invoice_id: 3,
    invoice_number: "T-2025-003",
    client_id: 3,
    client_name: "خالد عبدالله",
    piece_type: "جاكيت",
    delivery_date: "2025-03-25",
    status: "delivered",
    measurements: { chest: 98, waist: 82 },
    fabric: "تويد",
    created_at: "2025-03-05T08:00:00Z",
    updated_at: "2025-03-22T16:00:00Z",
  },
];

let invoicesStore = [...mockInvoices];
let ordersStore = [...mockOrders];

function filterInvoices(
  list: TTailoringInvoice[],
  params?: TGetTailoringInvoicesParams
): TTailoringInvoice[] {
  if (!params) return list;
  return list.filter((inv) => {
    if (params.client_id && inv.client_id !== params.client_id) return false;
    if (params.status && inv.status !== params.status) return false;
    if (params.date_from && inv.created_at < params.date_from) return false;
    if (params.date_to && inv.created_at > params.date_to + "T23:59:59") return false;
    return true;
  });
}

function filterOrders(
  list: TTailoringOrder[],
  params?: TGetTailoringOrdersParams
): TTailoringOrder[] {
  if (!params) return list;
  return list.filter((ord) => {
    if (params.client_id && ord.client_id !== params.client_id) return false;
    if (params.status && ord.status !== params.status) return false;
    if (params.date_from && ord.created_at < params.date_from) return false;
    if (params.date_to && ord.created_at > params.date_to + "T23:59:59") return false;
    return true;
  });
}

export function getMockTailoringInvoices(
  params?: TGetTailoringInvoicesParams
): TPaginationResponse<TTailoringInvoice> {
  const filtered = filterInvoices(invoicesStore, params);
  const page = params?.page ?? 1;
  const perPage = params?.per_page ?? 15;
  const start = (page - 1) * perPage;
  const data = filtered.slice(start, start + perPage);
  return {
    data,
    current_page: page,
    total: filtered.length,
    total_pages: Math.ceil(filtered.length / perPage) || 1,
  };
}

export function getMockTailoringInvoiceById(id: number): TTailoringInvoice | null {
  return invoicesStore.find((i) => i.id === id) ?? null;
}

export function addMockTailoringInvoice(
  body: TCreateTailoringInvoiceRequest,
  clientName: string
): TTailoringInvoice {
  nextInvoiceId++;
  nextOrderId++;
  const inv: TTailoringInvoice = {
    id: nextInvoiceId,
    invoice_number: `T-2025-${String(nextInvoiceId).padStart(3, "0")}`,
    client_id: body.client_id,
    client_name: clientName,
    piece_type: body.piece_type,
    delivery_date: body.delivery_date,
    status: "new",
    price: body.price,
    deposit: body.deposit,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const order: TTailoringOrder = {
    id: nextOrderId,
    invoice_id: inv.id,
    invoice_number: inv.invoice_number,
    client_id: body.client_id,
    client_name: clientName,
    piece_type: body.piece_type,
    delivery_date: body.delivery_date,
    status: "new",
    measurements: body.measurements,
    fabric: body.fabric,
    notes: body.notes,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  invoicesStore = [inv, ...invoicesStore];
  ordersStore = [order, ...ordersStore];
  return inv;
}

export function getMockTailoringOrders(
  params?: TGetTailoringOrdersParams
): TPaginationResponse<TTailoringOrder> {
  const filtered = filterOrders(ordersStore, params);
  const page = params?.page ?? 1;
  const perPage = params?.per_page ?? 15;
  const start = (page - 1) * perPage;
  const data = filtered.slice(start, start + perPage);
  return {
    data,
    current_page: page,
    total: filtered.length,
    total_pages: Math.ceil(filtered.length / perPage) || 1,
  };
}

export function getMockTailoringOrderById(id: number): TTailoringOrder | null {
  return ordersStore.find((o) => o.id === id) ?? null;
}

export function updateMockTailoringOrder(
  id: number,
  body: TUpdateTailoringOrderRequest
): TTailoringOrder | null {
  const order = ordersStore.find((o) => o.id === id);
  if (!order) return null;
  if (body.status !== undefined) order.status = body.status;
  if (body.measurements !== undefined) order.measurements = body.measurements;
  if (body.fabric !== undefined) order.fabric = body.fabric;
  if (body.notes !== undefined) order.notes = body.notes;
  if (body.delivery_date !== undefined) order.delivery_date = body.delivery_date;
  order.updated_at = new Date().toISOString();

  const inv = invoicesStore.find((i) => i.invoice_number === order.invoice_number);
  if (inv && body.status !== undefined) {
    inv.status = body.status;
    inv.updated_at = order.updated_at;
  }
  return order;
}

export function getMockTailoringReportSummary(
  _params?: { date_from?: string; date_to?: string; branch_id?: number }
): TTailoringReportSummary {
  const totalOrders = ordersStore.length;
  const readyOrders = ordersStore.filter(
    (o) => o.status === "ready_for_delivery" || o.status === "delivered"
  ).length;
  const lateOrders = ordersStore.filter((o) => {
    if (o.status === "delivered") return false;
    return new Date(o.delivery_date) < new Date();
  }).length;
  const inProgressOrders = ordersStore.filter(
    (o) =>
      o.status === "in_progress" ||
      o.status === "at_option" ||
      o.status === "ready_for_trial"
  ).length;
  const totalRevenue = invoicesStore.reduce((s, i) => s + i.price, 0);

  return {
    total_orders: totalOrders,
    ready_orders: readyOrders,
    late_orders: lateOrders,
    in_progress_orders: inProgressOrders,
    total_revenue: totalRevenue,
  };
}
