/**
 * Shared helpers for rent/sold order creation (POST /orders) and related UI
 * (employee combobox params, date strings). Keeps ChooseClient, CreateOrderForm,
 * ChooseClothes filters, and sales order builders aligned.
 */

import { format } from "date-fns";
import type { TEntity } from "@/lib/types/entity.types";
import type { TGetEmployeesParams } from "../employees/employees.types";
import type { TCreateOrderRequest } from "./orders.types";

/** `throw new Error(MIXED_ORDER_PROCESS_TYPES_ERROR)` when cart mixes rent + buy. */
export const MIXED_ORDER_PROCESS_TYPES_ERROR = "mixed_order_types" as const;

export function visitDatetimeFromDeliveryYmd(ymd: string): string {
  const part = ymd.trim().split("T")[0].split(" ")[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(part)) {
    return `${part} 00:00:00`;
  }
  const t = new Date();
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, "0");
  const d = String(t.getDate()).padStart(2, "0");
  return `${y}-${m}-${d} 00:00:00`;
}

export function deriveOrderProcessType(
  products: { type: string }[]
): "rent" | "sold" | null {
  if (products.length === 0) return null;
  let sawRent = false;
  let sawBuy = false;
  for (const p of products) {
    if (p.type === "buy") sawBuy = true;
    else sawRent = true;
  }
  if (sawRent && sawBuy) return null;
  return sawBuy ? "sold" : "rent";
}

/** Order API / clothes filter: date portion Y-m-d */
export function formatOrderApiDateYmd(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

/** Pickup `delivery_date` for POST /orders (Y-m-d); defaults to today when unset. */
export function formatOrderPickupDateYmdOrToday(pickup: Date | undefined): string {
  return pickup ? formatOrderApiDateYmd(pickup) : formatOrderApiDateYmd(new Date());
}

/** Order API: local date-time as Y-m-d H:i:s */
export function formatOrderApiDateTime(d: Date): string {
  return format(d, "yyyy-MM-dd HH:mm:ss");
}

/** Shared `delivery_date` / `visit_datetime` / rent-only fields for POST /orders. */
export type CreateOrderDateFields = Pick<
  TCreateOrderRequest,
  "delivery_date" | "visit_datetime" | "occasion_datetime" | "days_of_rent"
>;

export function buildCreateOrderDateFields(input: {
  processType: "rent" | "sold";
  receiveDate?: Date;
  /** Rent: customer return visit (maps to `visit_datetime`). */
  returnVisitDate?: Date;
  orderLevelOccasionDatetime?: string;
  orderLevelDaysOfRent?: number;
}): CreateOrderDateFields {
  const deliveryYmd = formatOrderPickupDateYmdOrToday(input.receiveDate);
  const out: CreateOrderDateFields = { delivery_date: deliveryYmd };
  if (input.processType === "rent" && input.returnVisitDate) {
    out.visit_datetime = formatOrderApiDateTime(input.returnVisitDate);
  }
  if (input.processType === "sold") {
    out.visit_datetime = visitDatetimeFromDeliveryYmd(deliveryYmd);
  }
  if (input.processType === "rent" && input.orderLevelOccasionDatetime) {
    out.occasion_datetime = input.orderLevelOccasionDatetime;
  }
  if (input.processType === "rent" && input.orderLevelDaysOfRent != null) {
    out.days_of_rent = input.orderLevelDaysOfRent;
  }
  return out;
}

/** Sold orders must not repeat the same `cloth_id` on multiple lines. */
export function clothIdsHaveDuplicatesForSoldOrder(clothIds: number[]): boolean {
  return clothIds.length > 0 && new Set(clothIds).size !== clothIds.length;
}

/** Laravel keys that map to the new-client nested form when creating an order with `existing_client: false`. */
const NEW_CLIENT_ORDER_NESTED_FIELDS = new Set([
  "name",
  "date_of_birth",
  "national_id",
  "source",
  "phone",
  "address",
  "city_id",
  "notes",
  "phone2",
]);

/**
 * Maps `client.*` and nested phone keys from StoreOrderRequest validation to RHF paths.
 * Returns `null` for keys that should only appear on the toast (e.g. `items.0.cloth_id`).
 */
export function mapLaravelKeyToNewClientOrderFormPath(apiKey: string): string | null {
  if (apiKey.startsWith("client.")) {
    const sub = apiKey.slice("client.".length);
    return NEW_CLIENT_ORDER_NESTED_FIELDS.has(sub) ? sub : null;
  }
  if (apiKey === "phones.0.phone") return "phone";
  if (apiKey === "phones.1.phone") return "phone2";
  return null;
}

/**
 * Laravel validation keys that correspond to fields on the order review form (CreateOrderForm).
 * Other keys still appear in {@link resolveError} but are not attached as field errors.
 */
const ORDER_REVIEW_FORM_LARAVEL_PATH =
  /^(paid|delivery_date|employee_id|occasion_datetime|visit_datetime|days_of_rent|order_notes|has_order_discount|order_discount_type|order_discount_value|items\.\d+\.(cloth_id|price|type|days_of_rent|notes|has_discount|discount_type|discount_value|occasion_datetime|delivery_date))$/;

export function mapLaravelKeyToOrderReviewFormPath(apiKey: string): string | null {
  return ORDER_REVIEW_FORM_LARAVEL_PATH.test(apiKey) ? apiKey : null;
}

/**
 * Params for {@link EmployeesSelect} when scoping by branch.
 * API only supports `branch_id` (same pattern as ChooseClient / order filters).
 */
export function buildEmployeeSelectParamsForBranchContext(
  entityType: TEntity | undefined,
  entityId: string | number | undefined | null
): TGetEmployeesParams {
  const base: TGetEmployeesParams = {
    per_page: 20,
    employment_status: "active",
  };
  if (entityType !== "branch") return base;
  const n =
    typeof entityId === "number"
      ? entityId
      : typeof entityId === "string" && entityId.trim() !== ""
        ? Number(entityId)
        : NaN;
  if (Number.isFinite(n) && n > 0) {
    return { ...base, branch_id: n };
  }
  return base;
}
