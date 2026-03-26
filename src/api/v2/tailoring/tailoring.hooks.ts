import {
  mutationOptions,
  queryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getTailoringInvoices,
  getTailoringInvoiceById,
  createTailoringInvoice,
  getTailoringOrders,
  getTailoringOrderById,
  updateTailoringOrder,
  getTailoringReportSummary,
} from "./tailoring.service";
import type {
  TGetTailoringInvoicesParams,
  TGetTailoringOrdersParams,
  TCreateTailoringInvoiceRequest,
  TUpdateTailoringOrderRequest,
  TGetTailoringReportParams,
} from "./tailoring.types";

export const TAILORING_KEY = "tailoring";

export function useGetTailoringInvoicesQueryOptions(
  params?: TGetTailoringInvoicesParams
) {
  return queryOptions({
    queryKey: [TAILORING_KEY, "invoices", params],
    queryFn: () => getTailoringInvoices(params),
    staleTime: 1000 * 60,
  });
}

export function useGetTailoringInvoicesQuery(
  params?: TGetTailoringInvoicesParams
) {
  return useQuery(useGetTailoringInvoicesQueryOptions(params));
}

export function useGetTailoringInvoiceByIdQueryOptions(id: number | null) {
  return queryOptions({
    queryKey: [TAILORING_KEY, "invoice", id],
    queryFn: () => getTailoringInvoiceById(id!),
    enabled: !!id,
  });
}

export function useGetTailoringInvoiceByIdQuery(id: number | null) {
  return useQuery({
    ...useGetTailoringInvoiceByIdQueryOptions(id),
    enabled: !!id,
  });
}

export function useCreateTailoringInvoiceMutationOptions() {
  const queryClient = useQueryClient();
  return mutationOptions({
    mutationFn: (body: TCreateTailoringInvoiceRequest) =>
      createTailoringInvoice(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TAILORING_KEY] });
    },
  });
}

export function useGetTailoringOrdersQueryOptions(
  params?: TGetTailoringOrdersParams
) {
  return queryOptions({
    queryKey: [TAILORING_KEY, "orders", params],
    queryFn: () => getTailoringOrders(params),
    staleTime: 1000 * 60,
  });
}

export function useGetTailoringOrdersQuery(
  params?: TGetTailoringOrdersParams
) {
  return useQuery(useGetTailoringOrdersQueryOptions(params));
}

export function useGetTailoringOrderByIdQueryOptions(id: number | null) {
  return queryOptions({
    queryKey: [TAILORING_KEY, "order", id],
    queryFn: () => getTailoringOrderById(id!),
    enabled: !!id,
  });
}

export function useGetTailoringOrderByIdQuery(id: number | null) {
  return useQuery({
    ...useGetTailoringOrderByIdQueryOptions(id),
    enabled: !!id,
  });
}

export function useUpdateTailoringOrderMutationOptions() {
  const queryClient = useQueryClient();
  return mutationOptions({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: TUpdateTailoringOrderRequest;
    }) => updateTailoringOrder(id, body),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: [TAILORING_KEY, "order", id] });
      queryClient.invalidateQueries({ queryKey: [TAILORING_KEY, "orders"] });
      queryClient.invalidateQueries({ queryKey: [TAILORING_KEY, "invoices"] });
    },
  });
}

export function useGetTailoringReportSummaryQueryOptions(
  params?: TGetTailoringReportParams
) {
  return queryOptions({
    queryKey: [TAILORING_KEY, "report", "summary", params],
    queryFn: () => getTailoringReportSummary(params),
    staleTime: 1000 * 60,
  });
}

export function useGetTailoringReportSummaryQuery(
  params?: TGetTailoringReportParams
) {
  return useQuery(useGetTailoringReportSummaryQueryOptions(params));
}
