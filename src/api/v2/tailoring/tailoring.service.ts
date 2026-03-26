/** Tailoring service backed by mock data (no HTTP API yet) */

import type { TPaginationResponse } from "@/api/api-common.types";
import type {
  TTailoringInvoice,
  TTailoringOrder,
  TCreateTailoringInvoiceRequest,
  TUpdateTailoringOrderRequest,
  TGetTailoringInvoicesParams,
  TGetTailoringOrdersParams,
  TTailoringReportSummary,
  TGetTailoringReportParams,
} from "./tailoring.types";
import {
  getMockTailoringInvoices,
  getMockTailoringInvoiceById,
  addMockTailoringInvoice,
  getMockTailoringOrders,
  getMockTailoringOrderById,
  updateMockTailoringOrder,
  getMockTailoringReportSummary,
} from "./tailoring.mock";

export async function getTailoringInvoices(
  params?: TGetTailoringInvoicesParams
): Promise<TPaginationResponse<TTailoringInvoice> | null> {
  return Promise.resolve(getMockTailoringInvoices(params));
}

export async function getTailoringInvoiceById(
  id: number
): Promise<TTailoringInvoice | null> {
  return Promise.resolve(getMockTailoringInvoiceById(id));
}

export async function createTailoringInvoice(
  body: TCreateTailoringInvoiceRequest & { client_name?: string }
): Promise<TTailoringInvoice | null> {
  const clientName = body.client_name ?? `عميل #${body.client_id}`;
  const inv = addMockTailoringInvoice(body, clientName);
  return Promise.resolve(inv);
}

export async function getTailoringOrders(
  params?: TGetTailoringOrdersParams
): Promise<TPaginationResponse<TTailoringOrder> | null> {
  return Promise.resolve(getMockTailoringOrders(params));
}

export async function getTailoringOrderById(
  id: number
): Promise<TTailoringOrder | null> {
  return Promise.resolve(getMockTailoringOrderById(id));
}

export async function updateTailoringOrder(
  id: number,
  body: TUpdateTailoringOrderRequest
): Promise<TTailoringOrder | null> {
  return Promise.resolve(updateMockTailoringOrder(id, body));
}

export async function getTailoringReportSummary(
  params?: TGetTailoringReportParams
): Promise<TTailoringReportSummary | null> {
  return Promise.resolve(getMockTailoringReportSummary(params));
}
