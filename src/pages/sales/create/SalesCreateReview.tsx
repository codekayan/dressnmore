import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  ChevronRight,
  User,
  FileText,
  Percent,
  Banknote,
  StickyNote,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { SalesStepsStepper } from "@/components/custom/SalesStepsStepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CashboxesSelect } from "@/components/custom/CashboxesSelect";
import { useMutation } from "@tanstack/react-query";
import { useCreateSalesInvoiceMutationOptions } from "@/api/v2/sales/sales.hooks";
import { formatPhone } from "@/utils/formatPhone";
import { format } from "date-fns";
import type { TClientResponse } from "@/api/v2/clients/clients.types";
import { resolveError } from "@/api/api.utils";

type InvoiceItem = {
  product_id: number;
  product_code: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  discount: number;
};

type LocationState = {
  client_id: number;
  branch_id?: number;
  client?: TClientResponse;
  items: InvoiceItem[];
};

const PAYMENT_METHODS = [
  { value: "cash", label: "نقدي" },
  { value: "bank_transfer", label: "تحويل بنكي" },
  { value: "check", label: "شيك" },
] as const;

export default function SalesCreateReview() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank_transfer" | "check">("cash");
  const [cashboxId, setCashboxId] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation(useCreateSalesInvoiceMutationOptions());

  useEffect(() => {
    if (!state?.client_id || !state?.items?.length) {
      navigate("/sales/invoices/create/choose-client");
      toast.error("يجب إكمال الخطوات السابقة");
    }
  }, [state, navigate]);

  const client = state?.client;
  const clientName =
    client?.name ||
    [client?.first_name, client?.middle_name, client?.last_name]
      .filter(Boolean)
      .join(" ");

  const subtotal =
    state?.items?.reduce(
      (sum, i) => sum + i.quantity * i.unit_price - (i.discount || 0),
      0
    ) ?? 0;
  const total = Math.max(0, subtotal - invoiceDiscount);

  const handleSubmit = () => {
    if (!state?.client_id || !state?.items?.length) {
      toast.error("بيانات غير مكتملة");
      return;
    }
    if (!state.branch_id) {
      toast.error("يجب اختيار الفرع لإنشاء طلب بيع");
      return;
    }
    mutation.mutate(
      {
        client_id: state.client_id,
        client_name: clientName || undefined,
        branch_id: Number(state.branch_id),
        delivery_date: format(new Date(), "yyyy-MM-dd"),
        items: state.items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount: i.discount || 0,
        })),
        discount: invoiceDiscount,
        payment_amount: paymentAmount,
        payment_method: paymentMethod,
        cashbox_id: cashboxId ? Number(cashboxId) : undefined,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: (invoice) => {
          if (invoice) {
            toast.success("تم إنشاء الفاتورة بنجاح");
            navigate(`/sales/invoices/${invoice.id}`);
          }
        },
        onError: (error: unknown) => {
          toast.error("حدث خطأ أثناء إنشاء الفاتورة", {
            description: resolveError(error),
          });
        },
      }
    );
  };

  if (!state?.client_id || !state?.items?.length) return null;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[linear-gradient(180deg,hsl(220_20%_98%)_0%,hsl(220_14%_96%)_100%)] dark:bg-slate-950"
    >
      <div className="w-full space-y-8 py-8 px-4 lg:px-8">
        <nav className="flex items-center gap-2 text-sm">
          <Link
            to="/sales/invoices"
            className="text-slate-500 dark:text-slate-400 hover:text-[#5170ff] transition-colors font-medium"
          >
            قائمة الفواتير
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-semibold">
            إنشاء فاتورة بيع جديدة
          </span>
        </nav>

        <div className="sticky top-0 z-20 -mx-4 -mt-8 px-4 pt-8 pb-4 lg:-mx-8 lg:px-8 lg:pt-8 lg:pb-4 bg-[linear-gradient(180deg,hsl(220_20%_98%)_0%,hsl(220_14%_96%)_100%)] dark:bg-slate-950">
          <SalesStepsStepper
            currentStep={3}
            stepState={{
              1: { client_id: state.client_id, branch_id: state.branch_id, client: state.client },
              2: {
                client_id: state.client_id,
                branch_id: state.branch_id,
                client: state.client,
                items: state.items,
              },
            }}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            المراجعة النهائية
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            راجع التفاصيل، أضف الخصم والدفع، ثم أنشئ الفاتورة
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">
          {/* Summary panel */}
          <aside className="w-full order-first lg:order-none lg:col-start-2 lg:row-start-1">
            <div className="sticky top-24 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#5170ff] to-[#3d5ae0] px-8 py-8">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-50" />
                <div className="relative flex items-center gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md ring-1 ring-white/30">
                    <FileText className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                      ملخص الفاتورة
                    </h2>
                    <p className="mt-1 text-sm text-white/90">
                      {state.items.length} منتج · الإجمالي {total.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>المنتج</span>
                  <span>الإجمالي</span>
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {state.items.map((item) => (
                    <div
                      key={item.product_id}
                      className="flex items-center justify-between gap-4 px-6 py-3"
                    >
                      <span className="font-mono text-sm text-slate-900 dark:text-slate-100">
                        {item.product_code} × {item.quantity}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {(item.quantity * item.unit_price - (item.discount || 0)).toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-700 px-6 py-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">الإجمالي الفرعي</span>
                  <span className="font-semibold tabular-nums">{subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">خصم الفاتورة</span>
                  <span className="font-semibold tabular-nums">-{invoiceDiscount.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م</span>
                </div>
                <div className="flex justify-between items-center pt-3 mt-1 border-t border-slate-200 dark:border-slate-600">
                  <span className="font-bold text-slate-800 dark:text-slate-200">الإجمالي النهائي</span>
                  <span className="text-lg font-bold text-[#5170ff] tabular-nums">
                    {total.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م
                  </span>
                </div>
              </div>

              <div className="p-6">
                <Button
                  onClick={handleSubmit}
                  disabled={mutation.isPending}
                  className="w-full h-12 rounded-xl bg-[#5170ff] hover:bg-[#4560e6] text-white font-semibold shadow-lg shadow-[#5170ff]/30 transition-all hover:shadow-xl hover:shadow-[#5170ff]/40 active:scale-[0.98] disabled:opacity-50"
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      جاري إنشاء الفاتورة...
                    </>
                  ) : (
                    <>
                      إنشاء الفاتورة
                      <ArrowRight className="mr-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1 space-y-6">
            {client && (
              <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                      <User className="h-5 w-5 text-[#5170ff]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        معلومات العميل
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        العميل المختار لهذه الفاتورة
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/40 dark:ring-slate-700/40">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        الاسم الكامل
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {clientName || "—"}
                      </p>
                    </div>
                    {client.phones?.length ? (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/40 dark:ring-slate-700/40">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          أرقام الهاتف
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                          {client.phones
                            ?.map((p) => formatPhone(p.phone, ""))
                            .filter(Boolean)
                            .join("، ") || "—"}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                    <Percent className="h-5 w-5 text-[#5170ff]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      خصم الفاتورة
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      خصم إضافي على إجمالي الفاتورة (ج.م)
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-2">
                  <Label>مبلغ الخصم (ج.م)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={invoiceDiscount || ""}
                    onChange={(e) =>
                      setInvoiceDiscount(Number(e.target.value) || 0)
                    }
                  />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                    <Banknote className="h-5 w-5 text-[#5170ff]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      تسجيل الدفع
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      اختياري — يمكن تسجيل الدفع لاحقاً
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>مبلغ الدفع (ج.م)</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={paymentAmount || ""}
                      onChange={(e) =>
                        setPaymentAmount(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>طريقة الدفع</Label>
                    <Select
                      value={paymentMethod}
                      onValueChange={(v) =>
                        setPaymentMethod(v as "cash" | "bank_transfer" | "check")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_METHODS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>الصندوق</Label>
                  <CashboxesSelect
                    value={cashboxId}
                    onChange={setCashboxId}
                    placeholder="اختر الصندوق"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                    <StickyNote className="h-5 w-5 text-[#5170ff]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      ملاحظات
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      اختياري
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="أضف ملاحظات للفاتورة..."
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
