/** Sales invoice types */

import type { TCreateClientRequest } from "../clients/clients.types";

export type TSalesInvoiceItem = {
  id: number;
  product_id: number;
  product_code: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  discount?: number;
  total: number;
};

export type TSalesInvoice = {
  id: number;
  invoice_number: string;
  client_id: number;
  client_name: string;
  branch_id?: number;
  branch_name?: string;
  employee_id?: number;
  employee_name?: string;
  items: TSalesInvoiceItem[];
  items_count: number;
  total_amount: number;
  total_paid: number;
  total_remaining: number;
  discount?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
};

export type TCreateSalesInvoiceItem = {
  product_id: number;
  quantity: number;
  unit_price: number;
  discount?: number;
};

type TCreateSalesInvoiceBase = {
  client_name?: string;
  /** POST /orders (process_type: sold): Y-m-d */
  delivery_date: string;
  branch_id: number;
  employee_id?: number;
  items: TCreateSalesInvoiceItem[];
  discount?: number;
  payment_amount?: number;
  paid?: number;
  payment_method?: "cash" | "bank_transfer" | "check";
  cashbox_id?: number;
  notes?: string;
};

/** Existing client: client_id. New client: existing_client false + client body (StoreOrderRequest shape). */
export type TCreateSalesInvoiceRequest =
  | (TCreateSalesInvoiceBase & { existing_client?: true; client_id: number })
  | (TCreateSalesInvoiceBase & {
      existing_client: false;
      client: TCreateClientRequest;
    });

export type TGetSalesInvoicesParams = {
  page?: number;
  per_page?: number;
  client_id?: number;
  branch_id?: number;
  employee_id?: number;
  date_from?: string;
  date_to?: string;
};

export type TSalesReportSummary = {
  total_sales: number;
  invoices_count: number;
  average_invoice_value: number;
};

export type TGetSalesReportParams = {
  date_from?: string;
  date_to?: string;
  branch_id?: number;
  employee_id?: number;
};
