import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

/**
 * Parse filename from Content-Disposition header (e.g. attachment; filename="orders_2026-03-08.xlsx").
 * Used for export endpoints that return binary XLSX.
 */
export function parseFilenameFromContentDisposition(headers: unknown): string | undefined {
  if (!headers || typeof headers !== "object") return undefined;
  const raw =
    "content-disposition" in headers && typeof (headers as Record<string, string>)["content-disposition"] === "string"
      ? (headers as Record<string, string>)["content-disposition"]
      : "get" in headers && typeof (headers as { get: (n: string) => unknown }).get === "function"
        ? (headers as { get: (n: string) => unknown }).get("content-disposition")
        : undefined;
  const str = typeof raw === "string" ? raw : undefined;
  if (!str) return undefined;
  const match = str.split("filename=")?.[1]?.replace(/^["']|["']$/g, "")?.trim();
  return match || undefined;
}

/**
 * Trigger browser download of a blob (e.g. Excel export).
 * Uses optional filename from API Content-Disposition, or fallback.
 */
export function downloadBlob(blob: Blob, filename?: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename?.trim() || "export.xlsx";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

/** Laravel `errors` object: first message per key (supports dotted keys like items.0.cloth_id). */
export function extractLaravelValidationErrors(error: unknown): Record<string, string> {
  const e = error as { response?: { data?: { errors?: Record<string, unknown> } } };
  const raw = e?.response?.data?.errors;
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, string> = {};
  for (const key of Object.keys(raw)) {
    const v = raw[key];
    if (Array.isArray(v) && v.length > 0 && typeof v[0] === "string") {
      out[key] = v[0];
    } else if (typeof v === "string") {
      out[key] = v;
    }
  }
  return out;
}

/**
 * Maps Laravel validation keys to react-hook-form field errors.
 * Service layer must rethrow the original Axios error (not `new Error(resolveError(...))`) so `response.data.errors` exists.
 */
export function applyLaravelValidationErrorsToForm<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  mapApiKeyToPath?: (apiKey: string) => Path<T> | null | undefined
): void {
  const ve = extractLaravelValidationErrors(error);
  for (const [apiKey, message] of Object.entries(ve)) {
    const path = mapApiKeyToPath ? mapApiKeyToPath(apiKey) : (apiKey as Path<T>);
    if (path == null || path === ("" as Path<T>)) continue;
    setError(path, { type: "server", message });
  }
}

export const resolveError = (error: any) => {
  if (error.response) {
    let msg =
      error.response.data.message || "حدث خطأ. الرجاء المحاولة مرة أخرى.";
    const rawErrors = error.response.data.errors;
    if (rawErrors && typeof rawErrors === "object") {
      const lines: string[] = [];
      for (const key of Object.keys(rawErrors)) {
        const arr = rawErrors[key];
        if (Array.isArray(arr) && arr.length > 0 && arr[0]) {
          lines.push(String(arr[0]));
        }
      }
      if (lines.length > 0) {
        msg += " " + lines.slice(0, 10).join("؛ ");
      }
    }
    return msg.trim();
  } else if (error.request) {
    // The request was made but no response was received
    return "No response from server. Please check your network connection.";
  } else {
    // Something happened in setting up the request that triggered an Error
    return error.message || "An unexpected error occurred.";
  }
};

export const populateError = (error: any, msg: string) => {
  throw new Error(
    error instanceof Error ? error.message : error.message || msg
  );
};
