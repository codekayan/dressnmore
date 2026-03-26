import {
  mutationOptions,
  queryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getSalesInvoices,
  getSalesInvoiceById,
  createSalesInvoice,
  updateSalesInvoice,
  addPaymentToSalesInvoice,
  getSalesReportSummary,
} from "./sales.service";
import { ORDERS_KEY } from "@/api/v2/orders/orders.hooks";
import type {
  TGetSalesInvoicesParams,
  TCreateSalesInvoiceRequest,
  TGetSalesReportParams,
} from "./sales.types";

export const SALES_KEY = "sales";

export function useGetSalesInvoicesQueryOptions(params?: TGetSalesInvoicesParams) {
  return queryOptions({
    queryKey: [SALES_KEY, "invoices", params],
    queryFn: () => getSalesInvoices(params),
    staleTime: 1000 * 60,
  });
}

export function useGetSalesInvoicesQuery(params?: TGetSalesInvoicesParams) {
  return useQuery(useGetSalesInvoicesQueryOptions(params));
}

export function useGetSalesInvoiceByIdQueryOptions(id: number | null) {
  return queryOptions({
    queryKey: [SALES_KEY, "invoice", id],
    queryFn: () => getSalesInvoiceById(id!),
    enabled: !!id,
  });
}

export function useGetSalesInvoiceByIdQuery(id: number | null) {
  return useQuery({
    ...useGetSalesInvoiceByIdQueryOptions(id),
    enabled: !!id,
  });
}

export function useCreateSalesInvoiceMutationOptions() {
  const queryClient = useQueryClient();
  return mutationOptions({
    mutationFn: (body: TCreateSalesInvoiceRequest) => createSalesInvoice(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SALES_KEY] });
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY] });
    },
  });
}

export function useUpdateSalesInvoiceMutationOptions() {
  const queryClient = useQueryClient();
  return mutationOptions({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: Partial<TCreateSalesInvoiceRequest>;
    }) => updateSalesInvoice(id, body),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: [SALES_KEY, "invoice", id] });
      queryClient.invalidateQueries({ queryKey: [SALES_KEY, "invoices"] });
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY, id] });
    },
  });
}

export function useAddPaymentToSalesInvoiceMutationOptions() {
  const queryClient = useQueryClient();
  return mutationOptions({
    mutationFn: ({
      invoiceId,
      amount,
      paymentMethod,
      notes,
    }: {
      invoiceId: number;
      amount: number;
      paymentMethod: "cash" | "bank_transfer" | "check";
      notes?: string;
    }) =>
      addPaymentToSalesInvoice(invoiceId, amount, paymentMethod, notes),
    onSuccess: (_, { invoiceId }) => {
      queryClient.invalidateQueries({
        queryKey: [SALES_KEY, "invoice", invoiceId],
      });
      queryClient.invalidateQueries({ queryKey: [SALES_KEY, "invoices"] });
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY, invoiceId] });
    },
  });
}

export function useGetSalesReportSummaryQueryOptions(
  params?: TGetSalesReportParams
) {
  return queryOptions({
    queryKey: [SALES_KEY, "report", "summary", params],
    queryFn: () => getSalesReportSummary(params),
    staleTime: 1000 * 60,
  });
}

export function useGetSalesReportSummaryQuery(params?: TGetSalesReportParams) {
  return useQuery(useGetSalesReportSummaryQueryOptions(params));
}
