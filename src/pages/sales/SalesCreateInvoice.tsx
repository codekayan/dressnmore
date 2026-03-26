import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  User,
  FileText,
  Banknote,
  StickyNote,
  Loader2,
  CheckCircle,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SalesStepsStepper } from "@/components/custom/SalesStepsStepper";
import { CashboxesSelect } from "@/components/custom/CashboxesSelect";
import { useMutation } from "@tanstack/react-query";
import { useCreateSalesInvoiceMutationOptions } from "@/api/v2/sales/sales.hooks";
import { formatPhone } from "@/utils/formatPhone";
import type { SalesChooseProductsState } from "./SalesChooseProducts";
import { format } from "date-fns";
import { resolveError } from "@/api/api.utils";

const formSchema = z.object({
  discount: z.number().min(0).optional(),
  payment_amount: z.number().min(0).optional(),
  payment_method: z.enum(["cash", "bank_transfer", "check"]).optional(),
  cashbox_id: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const PAYMENT_METHODS = [
  { value: "cash", label: "نقدي" },
  { value: "bank_transfer", label: "تحويل بنكي" },
  { value: "check", label: "شيك" },
] as const;

export default function SalesCreateInvoice() {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as SalesChooseProductsState | null;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      discount: 0,
      payment_amount: 0,
      payment_method: "cash",
      cashbox_id: "",
      notes: "",
    },
  });

  const items = locationState?.items ?? [];
  const client = locationState?.client;
  const subtotal = items.reduce(
    (sum, i) => sum + i.quantity * i.unit_price - (i.discount || 0),
    0
  );
  const invoiceDiscount = form.watch("discount") ?? 0;
  const total = Math.max(0, subtotal - invoiceDiscount);
  const paid = form.watch("payment_amount") ?? 0;
  const remaining = Math.max(0, total - paid);

  const createMutation = useMutation(useCreateSalesInvoiceMutationOptions());

  useEffect(() => {
    if (!locationState?.client_id || !locationState?.items?.length) {
      toast.error("يجب اختيار العميل والمنتجات أولاً");
      navigate("/sales/choose-client");
    }
  }, [locationState, navigate]);

  const clientName = locationState?.client
    ? locationState.client.name ||
      [locationState.client.first_name, locationState.client.middle_name, locationState.client.last_name]
        .filter(Boolean)
        .join(" ")
    : undefined;

  const onSubmit = form.handleSubmit((values) => {
    if (!locationState) return;
    if (!locationState.branch_id) {
      toast.error("يجب اختيار الفرع");
      navigate("/sales/choose-client");
      return;
    }
    const lineIds = items.map((i) => i.product_id);
    if (new Set(lineIds).size !== lineIds.length) {
      toast.error("لا يمكن تكرار نفس القطعة في طلب البيع الواحد");
      return;
    }
    createMutation.mutate(
      {
        client_id: locationState.client_id,
        client_name: clientName,
        branch_id: locationState.branch_id,
        delivery_date:
          locationState.delivery_date?.trim() ||
          format(new Date(), "yyyy-MM-dd"),
        employee_id: locationState.employee_id,
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount: i.discount || 0,
        })),
        discount: values.discount || 0,
        payment_amount: values.payment_amount || 0,
        payment_method: values.payment_method || "cash",
        cashbox_id: values.cashbox_id ? Number(values.cashbox_id) : undefined,
        notes: values.notes,
      },
      {
        onSuccess: (inv) => {
          if (inv) {
            toast.success("تم إنشاء الفاتورة بنجاح");
            navigate(`/sales/invoices/${inv.id}`);
          }
        },
        onError: (err: unknown) => {
          toast.error("تعذر إنشاء الفاتورة", {
            description: resolveError(err),
          });
        },
      }
    );
  });

  if (!locationState?.client_id || !locationState?.items?.length) return null;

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
            قائمة فواتير البيع
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-semibold">
            إنشاء فاتورة بيع جديدة
          </span>
        </nav>

        <div className="sticky top-0 z-20 -mx-4 -mt-8 px-4 pt-8 pb-4 lg:-mx-8 lg:px-8 lg:pt-8 lg:pb-4 bg-[linear-gradient(180deg,hsl(220_20%_98%)_0%,hsl(220_14%_96%)_100%)] dark:bg-slate-950">
          <SalesStepsStepper
            currentStep={3}
            stepState={
              locationState
                ? { 1: locationState, 2: locationState, 3: locationState }
                : undefined
            }
            allowCurrentStepClick
          />
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">
          {/* Aside panel */}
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
                      {items.length} منتج · مراجعة نهائية
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>المنتج</span>
                  <span>المبلغ</span>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => {
                    const lineTotal =
                      item.quantity * item.unit_price - (item.discount || 0);
                    return (
                      <div
                        key={item.product_id}
                        className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.product_name ?? item.product_code}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono">{item.product_code}</span>
                          </p>
                        </div>
                        <span className="font-bold text-slate-900 dark:text-slate-100 shrink-0 tabular-nums">
                          {lineTotal.toFixed(0)} ج.م
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 px-6 py-6">
                {invoiceDiscount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      الخصم
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      -{invoiceDiscount.toFixed(0)} ج.م
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    الإجمالي
                  </span>
                  <span className="text-xl font-bold text-[#5170ff] tabular-nums">
                    {total.toFixed(0)} ج.م
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">
                    المدفوع
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {Number(paid).toFixed(0)} ج.م
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-4 font-bold">
                  <span className="text-slate-800 dark:text-slate-200">
                    المتبقي
                  </span>
                  <span className="text-lg text-slate-900 dark:text-slate-100 tabular-nums">
                    {remaining.toFixed(0)} ج.م
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 p-6 border-t border-slate-200 dark:border-slate-700">
                <Button
                  type="button"
                  onClick={onSubmit}
                  disabled={createMutation.isPending}
                  className="w-full h-12 rounded-xl bg-[#5170ff] hover:bg-[#4560e6] text-white font-semibold shadow-lg shadow-[#5170ff]/25 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="ml-3 h-5 w-5 animate-spin" />
                      جاري إنشاء الفاتورة...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="ml-3 h-5 w-5" />
                      إنشاء الفاتورة
                      <ArrowRight className="mr-3 h-5 w-5" />
                    </>
                  )}
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 h-10 rounded-xl border-2 border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={() => navigate(-1)}
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            </div>
          </aside>

          {/* Main form */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <Form {...form}>
              <form onSubmit={onSubmit} className="space-y-8">
                <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                  <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-8 py-6">
                    <div className="flex items-center gap-5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#5170ff]/10 ring-1 ring-[#5170ff]/20">
                        <FileText className="h-7 w-7 text-[#5170ff]" />
                      </div>
                      <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                          تفاصيل الفاتورة
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          مراجعة بيانات العميل، الخصم، والدفع
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8 p-8">
                    {client && (
                      <section
                        aria-label="معلومات العميل"
                        className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50"
                      >
                        <div className="flex items-center gap-3 mb-5">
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
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                          <div className="rounded-xl bg-white dark:bg-slate-900 p-4 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                              الاسم الكامل
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {[client.first_name, client.middle_name, client.last_name]
                                .filter(Boolean)
                                .join(" ") || client.name || "—"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-white dark:bg-slate-900 p-4 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                              الرقم القومي
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {(client as { national_id?: string })?.national_id || "—"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-white dark:bg-slate-900 p-4 ring-1 ring-slate-200/60 dark:ring-slate-700/50 sm:col-span-2 md:col-span-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                              أرقام الهاتف
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                              <span dir="ltr">
                                {client.phones
                                  ?.map((p) => formatPhone(p.phone, ""))
                                  .filter(Boolean)
                                  .join("، ") || "—"}
                              </span>
                            </p>
                          </div>
                        </div>
                      </section>
                    )}

                    <section
                      aria-label="الخصم والدفع"
                      className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50"
                    >
                      <div className="flex items-center gap-3 mb-5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                          <Banknote className="h-5 w-5 text-[#5170ff]" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            الخصم والدفع
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            أدخل خصم الفاتورة ومبلغ الدفع
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="discount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>خصم الفاتورة (ج.م)</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="0"
                                  className="h-10"
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const val = e.target.value.replace(
                                      /[^0-9.]/g,
                                      ""
                                    );
                                    field.onChange(
                                      val === "" ? 0 : parseFloat(val) || 0
                                    );
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="payment_amount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>المبلغ المدفوع (ج.م)</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="0.00"
                                  className="h-10"
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const val = e.target.value.replace(
                                      /[^0-9.]/g,
                                      ""
                                    );
                                    field.onChange(
                                      val === "" ? 0 : parseFloat(val) || 0
                                    );
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="payment_method"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>طريقة الدفع</FormLabel>
                              <FormControl>
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {PAYMENT_METHODS.map((m) => (
                                      <SelectItem
                                        key={m.value}
                                        value={m.value}
                                      >
                                        {m.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="cashbox_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>الصندوق</FormLabel>
                              <FormControl>
                                <CashboxesSelect
                                  value={field.value ?? ""}
                                  onChange={field.onChange}
                                  placeholder="اختر الصندوق"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </section>

                    <section
                      aria-label="ملاحظات"
                      className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50"
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                          <StickyNote className="h-5 w-5 text-[#5170ff]" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            ملاحظات الفاتورة
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            ملاحظات اختيارية
                          </p>
                        </div>
                      </div>
                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Textarea
                                placeholder="أدخل ملاحظات (اختياري)..."
                                className="resize-none rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                rows={4}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </section>
                  </div>
                </div>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
