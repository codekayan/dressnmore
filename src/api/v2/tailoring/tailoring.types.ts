/** Tailoring domain types */

export const TAILORING_ORDER_STATUSES = [
  "new",
  "in_progress",
  "at_option",
  "ready_for_trial",
  "ready_for_delivery",
  "delivered",
] as const;

export type TTailoringOrderStatus = (typeof TAILORING_ORDER_STATUSES)[number];

export const TAILORING_STATUS_LABELS: Record<TTailoringOrderStatus, string> = {
  new: "جديد",
  in_progress: "قيد التنفيذ",
  at_option: "عند الخيار",
  ready_for_trial: "جاهز للتجربة",
  ready_for_delivery: "جاهز للتسليم",
  delivered: "تم التسليم",
};

export type TTailoringInvoice = {
  id: number;
  invoice_number: string;
  client_id: number;
  client_name: string;
  piece_type: string;
  delivery_date: string;
  status: TTailoringOrderStatus;
  price: number;
  deposit?: number;
  created_at: string;
  updated_at: string;
};

export type TTailoringOrder = {
  id: number;
  invoice_id?: number;
  invoice_number?: string;
  client_id: number;
  client_name: string;
  piece_type: string;
  delivery_date: string;
  status: TTailoringOrderStatus;
  measurements?: Record<string, number | string>;
  fabric?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
};

export type TCreateTailoringInvoiceRequest = {
  client_id: number;
  piece_type: string;
  measurements?: Record<string, number | string>;
  fabric?: string;
  notes?: string;
  delivery_date: string;
  price: number;
  deposit?: number;
};

export type TUpdateTailoringOrderRequest = {
  status?: TTailoringOrderStatus;
  measurements?: Record<string, number | string>;
  fabric?: string;
  notes?: string;
  delivery_date?: string;
};

export type TGetTailoringInvoicesParams = {
  page?: number;
  per_page?: number;
  client_id?: number;
  status?: TTailoringOrderStatus;
  date_from?: string;
  date_to?: string;
};

export type TGetTailoringOrdersParams = {
  page?: number;
  per_page?: number;
  client_id?: number;
  status?: TTailoringOrderStatus;
  date_from?: string;
  date_to?: string;
};

export type TTailoringReportSummary = {
  total_orders: number;
  ready_orders: number;
  late_orders: number;
  in_progress_orders: number;
  total_revenue: number;
};

export type TGetTailoringReportParams = {
  date_from?: string;
  date_to?: string;
  branch_id?: number;
};
