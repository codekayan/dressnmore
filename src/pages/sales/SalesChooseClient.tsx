import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { toast } from "sonner";
import {
  User,
  ArrowLeft,
  ChevronRight,
  ShoppingBag,
  Plus,
  Trash2,
  Shirt,
  Banknote,
  StickyNote,
  Loader2,
  CheckCircle,
  ArrowRight,
  X,
} from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { SalesStepsStepper } from "@/components/custom/SalesStepsStepper";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { BranchesSelect } from "@/components/custom/BranchesSelect";
import { CashboxesSelect } from "@/components/custom/CashboxesSelect";
import { useGetClientQueryOptions } from "@/api/v2/clients/clients.hooks";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useCreateSalesInvoiceMutationOptions } from "@/api/v2/sales/sales.hooks";
import { useGetClothesQueryOptions } from "@/api/v2/clothes/clothes.hooks";
import type { TClothResponse } from "@/api/v2/clothes/clothes.types";
import { EmployeesSelect } from "@/components/custom/EmployeesSelect";
import type { TGetEmployeesParams } from "@/api/v2/employees/employees.types";
import { format } from "date-fns";
import { resolveError } from "@/api/api.utils";

const formSchema = z.object({
  client_id: z.string().min(1, "العميل مطلوب"),
  branch_id: z.string().min(1, "الفرع مطلوب لطلب البيع"),
  delivery_date: z.string().min(1, "موعد التسليم مطلوب"),
  employee_id: z.string().min(1, "يجب اختيار الموظف"),
  discount: z.number().min(0).optional(),
  payment_amount: z.number().min(0).optional(),
  payment_method: z.enum(["cash", "bank_transfer", "check"]).optional(),
  cashbox_id: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type SelectedItem = {
  product_id: number;
  product_code: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  discount: number;
  available_quantity?: number;
};

const PAYMENT_METHODS = [
  { value: "cash", label: "نقدي" },
  { value: "bank_transfer", label: "تحويل بنكي" },
  { value: "check", label: "شيك" },
] as const;

export type SalesChooseClientState = {
  client_id: number;
  branch_id?: number;
  /** Y-m-d for POST /orders (process_type: sold) */
  delivery_date?: string;
  employee_id?: number;
  client?: { name?: string; first_name?: string; middle_name?: string; last_name?: string; phones?: { phone?: string }[] };
};

export default function SalesChooseClient() {
  const navigate = useNavigate();
  const location = useLocation();
  const appliedRouteState = useRef<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      client_id: "",
      branch_id: "",
      delivery_date: format(new Date(), "yyyy-MM-dd"),
      employee_id: "",
      discount: 0,
      payment_amount: 0,
      payment_method: "cash",
      cashbox_id: "",
      notes: "",
    },
  });

  const clientId = form.watch("client_id");
  const branchIdWatch = form.watch("branch_id");

  useEffect(() => {
    const s = location.state as SalesChooseClientState | null;
    if (!s?.client_id) return;
    const key = `${s.client_id}-${s.branch_id ?? ""}-${s.delivery_date ?? ""}-${s.employee_id ?? ""}`;
    if (appliedRouteState.current === key) return;
    appliedRouteState.current = key;
    const cur = form.getValues();
    form.reset({
      ...cur,
      client_id: String(s.client_id),
      branch_id: s.branch_id != null ? String(s.branch_id) : cur.branch_id,
      delivery_date: s.delivery_date?.trim() || cur.delivery_date,
      employee_id:
        s.employee_id != null ? String(s.employee_id) : cur.employee_id,
    });
  }, [location.state, form]);

  const employeeParams: TGetEmployeesParams = useMemo(() => {
    const base: TGetEmployeesParams = {
      per_page: 20,
      employment_status: "active",
    };
    if (branchIdWatch) {
      return { ...base, branch_id: Number(branchIdWatch) };
    }
    return base;
  }, [branchIdWatch]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [addQty, setAddQty] = useState(1);
  const [addPrice, setAddPrice] = useState(0);
  const [addDiscount, setAddDiscount] = useState(0);
  const [items, setItems] = useState<SelectedItem[]>([]);

  const { data: clientData } = useQuery({
    ...useGetClientQueryOptions(Number(clientId)),
    enabled: !!clientId,
  });
  const client = clientData;

  const { data: clothesData } = useQuery({
    ...useGetClothesQueryOptions({
      page: 1,
      per_page: 200,
      status: "ready_for_rent",
      ...(branchIdWatch ? { branch_id: Number(branchIdWatch) } : {}),
    }),
  });
  const clothes = clothesData?.data ?? [];

  const addItem = () => {
    if (!selectedProductId) {
      toast.error("اختر منتجاً");
      return;
    }
    const cloth = clothes.find((c: TClothResponse) => c.id === Number(selectedProductId));
    if (!cloth) return;
    const available = (cloth as { available_quantity?: number }).available_quantity ?? 999;
    if (addQty <= 0) {
      toast.error("الكمية يجب أن تكون أكبر من صفر");
      return;
    }
    if (addQty > available) {
      toast.error(`المخزون يحتوي على ${available} قطعة`);
      return;
    }
    const existing = items.find((i) => i.product_id === cloth.id);
    if (existing) {
      const newTotal = existing.quantity + addQty;
      if (newTotal > available) {
        toast.error(`المخزون يحتوي على ${available} قطعة`);
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          i.product_id === cloth.id ? { ...i, quantity: i.quantity + addQty } : i
        )
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          product_id: cloth.id,
          product_code: cloth.code,
          product_name: cloth.description ?? cloth.code,
          quantity: addQty,
          unit_price: addPrice || 0,
          discount: addDiscount || 0,
          available_quantity: available,
        },
      ]);
    }
    setSelectedProductId("");
    setAddQty(1);
    setAddPrice(0);
    setAddDiscount(0);
    toast.success("تم إضافة المنتج");
  };

  const removeItem = (productId: number) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
    toast.success("تم إزالة المنتج");
  };

  const updateItem = (productId: number, field: keyof SelectedItem, value: number) => {
    setItems((prev) =>
      prev.map((i) => (i.product_id === productId ? { ...i, [field]: value } : i))
    );
  };

  const subtotal = items.reduce(
    (sum, i) => sum + i.quantity * i.unit_price - (i.discount || 0),
    0
  );
  const invoiceDiscount = form.watch("discount") ?? 0;
  const total = Math.max(0, subtotal - invoiceDiscount);
  const paid = form.watch("payment_amount") ?? 0;
  const remaining = Math.max(0, total - paid);

  const createMutation = useMutation(useCreateSalesInvoiceMutationOptions());

  const clientName = client
    ? client.name ||
      [client.first_name, client.middle_name, client.last_name]
        .filter(Boolean)
        .join(" ")
    : undefined;

  const currentStep =
    client && items.length >= 1 ? 3 : client ? 2 : 1;

  const handleCreateInvoice = form.handleSubmit((values) => {
    if (!clientId) {
      toast.error("اختر العميل");
      return;
    }
    if (items.length === 0) {
      toast.error("أضف منتجاً واحداً على الأقل");
      return;
    }
    createMutation.mutate(
      {
        client_id: Number(clientId),
        client_name: clientName,
        branch_id: Number(values.branch_id),
        delivery_date: values.delivery_date,
        employee_id: Number(values.employee_id),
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
        onSuccess: (invoice) => {
          if (invoice) {
            toast.success("تم إنشاء الفاتورة بنجاح");
            navigate(`/sales/invoices/${invoice.id}`);
          }
        },
        onError: (error: unknown) => {
          toast.error("خطأ في إنشاء الفاتورة", {
            description: resolveError(error),
          });
        },
      }
    );
  });

  const stepState = client
    ? {
        1: {
          client_id: Number(clientId),
          branch_id: Number(form.getValues("branch_id")) || undefined,
          delivery_date: form.getValues("delivery_date"),
          employee_id: Number(form.getValues("employee_id")) || undefined,
          client,
        },
        2: {
          client_id: Number(clientId),
          branch_id: Number(form.getValues("branch_id")) || undefined,
          delivery_date: form.getValues("delivery_date"),
          employee_id: Number(form.getValues("employee_id")) || undefined,
          client,
          items,
        },
        3: {
          client_id: Number(clientId),
          branch_id: Number(form.getValues("branch_id")) || undefined,
          delivery_date: form.getValues("delivery_date"),
          employee_id: Number(form.getValues("employee_id")) || undefined,
          client,
          items,
        },
      }
    : undefined;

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
            currentStep={currentStep}
            stepState={stepState}
            allowCurrentStepClick={items.length >= 1}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            إنشاء فاتورة بيع جديدة
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            اختر العميل والفرع، أضف المنتجات، ثم أدخل تفاصيل الفاتورة والدفع من نفس الصفحة
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">
          <aside className="w-full order-first lg:order-none lg:col-start-2 lg:row-start-1">
            <div className="sticky top-24 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] ring-1 ring-slate-200/80 dark:ring-slate-700/60">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#5170ff] via-[#4a67f5] to-[#3d5ae0] px-8 py-8">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.06\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-60" />
                <div className="relative flex items-center gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-sm ring-1 ring-white/40 shadow-lg">
                    <ShoppingBag className="h-8 w-8 text-white drop-shadow-sm" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-white drop-shadow-sm">
                      المنتجات المختارة
                    </h2>
                    <p className="mt-1 text-sm text-white/95">
                      {items.length} منتج مضافة إلى الفاتورة
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col">
                {items.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 p-10 text-center">
                    <ShoppingBag className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm text-slate-600 dark:text-slate-300 font-semibold">
                      لم تضف أي منتجات بعد
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      اختر المنتجات من القسم أدناه
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-[1fr_auto_auto] gap-3 px-6 py-3 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                      <span>المنتج</span>
                      <span className="text-center">الكمية</span>
                      <span className="text-end min-w-[4rem]">المبلغ</span>
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((item) => {
                        const lineTotal =
                          item.quantity * item.unit_price - (item.discount || 0);
                        return (
                          <div
                            key={item.product_id}
                            className="grid grid-cols-[1fr_auto_auto] gap-3 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors items-center"
                          >
                            <div className="min-w-0 flex items-center gap-3">
                              <div className="flex-1 min-w-0">
                                <p className="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                                  {item.product_code}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {item.product_name ?? item.product_code}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 shrink-0 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                                onClick={() => removeItem(item.product_id)}
                                title="إزالة"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums text-center">
                              {item.quantity}
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums min-w-[4rem] text-end">
                              {lineTotal.toFixed(0)} ج.م
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="border-t-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4 space-y-2.5">
                      {invoiceDiscount > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-500 dark:text-slate-400">خصم الفاتورة</span>
                          <span className="font-semibold text-amber-600 tabular-nums">
                            -{invoiceDiscount.toFixed(0)} ج.م
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center text-sm gap-4">
                        <span className="font-medium text-slate-600 dark:text-slate-400">الإجمالي</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {total.toFixed(0)} ج.م
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm gap-4">
                        <span className="font-medium text-slate-600 dark:text-slate-400">المدفوع</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-500 tabular-nums">
                          {paid.toFixed(0)} ج.م
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-3 mt-1 border-t border-slate-200 dark:border-slate-600 gap-4">
                        <span className="font-bold text-slate-800 dark:text-slate-200">المتبقي</span>
                        <span className="text-base font-bold text-[#5170ff] tabular-nums">
                          {remaining.toFixed(0)} ج.م
                        </span>
                      </div>
                    </div>
                  </>
                )}
                <div className="flex flex-col gap-3 p-6 border-t border-slate-200 dark:border-slate-700">
                  <Button
                    onClick={handleCreateInvoice}
                    disabled={!clientId || items.length === 0 || createMutation.isPending}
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
                </div>
              </div>
            </div>
          </aside>

          <Card className="overflow-hidden rounded-3xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] ring-1 ring-slate-200/80 dark:ring-slate-700/60 lg:col-start-1 lg:row-start-1">
            <CardHeader className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-8 py-6">
              <CardTitle className="flex items-center gap-4 text-xl text-slate-900 dark:text-slate-100">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#5170ff]/10 ring-1 ring-[#5170ff]/20">
                  <ShoppingBag className="h-7 w-7 text-[#5170ff]" />
                </div>
                <div>
                  <span>كل خطوات إنشاء فاتورة البيع</span>
                  <CardDescription className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-normal">
                    اختر العميل والفرع، أضف المنتجات، وأدخل الخصم والدفع من نفس البطاقة.
                  </CardDescription>
                </div>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-8 space-y-8">
              <Form {...form}>
                <form onSubmit={handleCreateInvoice} className="space-y-8">
                  <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                        <User className="h-5 w-5 text-[#5170ff]" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          العميل والفرع
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          اختر العميل والفرع لإصدار الفاتورة
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="client_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>العميل *</FormLabel>
                            <FormControl>
                              <ClientsSelect
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="اختر العميل"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="branch_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>الفرع *</FormLabel>
                            <FormControl>
                              <BranchesSelect
                                value={field.value ?? ""}
                                onChange={field.onChange}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="delivery_date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>موعد التسليم *</FormLabel>
                            <FormControl>
                              <Input type="date" className="h-10" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="employee_id"
                        render={({ field }) => (
                          <FormItem className="sm:col-span-2">
                            <FormLabel>الموظف (منشئ الفاتورة) *</FormLabel>
                            <FormControl>
                              <EmployeesSelect
                                params={employeeParams}
                                multi={false}
                                value={field.value}
                                onChange={field.onChange}
                                className="w-full"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </section>

                  <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                        <Shirt className="h-5 w-5 text-[#5170ff]" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          اختيار المنتجات
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          أضف المنتجات مع الكمية والسعر والخصم
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-5 ring-1 ring-slate-200/60 dark:ring-slate-700/50 space-y-4">
                      <h3 className="font-semibold text-sm">إضافة منتج</h3>
                      <div className="flex flex-wrap gap-4 items-end">
                        <div className="flex-1 min-w-[200px] space-y-2">
                          <Label>المنتج</Label>
                          <Select
                            value={selectedProductId}
                            onValueChange={setSelectedProductId}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="اختر منتجاً" />
                            </SelectTrigger>
                            <SelectContent>
                              {clothes.map((c: TClothResponse) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                  {c.code} — {c.description ?? "—"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="w-24 space-y-2">
                          <Label>الكمية</Label>
                          <Input
                            type="number"
                            min={1}
                            value={addQty}
                            onChange={(e) =>
                              setAddQty(Math.max(1, Number(e.target.value) || 1))
                            }
                          />
                        </div>
                        <div className="w-28 space-y-2">
                          <Label>السعر</Label>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={addPrice || ""}
                            onChange={(e) =>
                              setAddPrice(Number(e.target.value) || 0)
                            }
                          />
                        </div>
                        <div className="w-24 space-y-2">
                          <Label>الخصم</Label>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={addDiscount || ""}
                            onChange={(e) =>
                              setAddDiscount(Number(e.target.value) || 0)
                            }
                          />
                        </div>
                        <Button type="button" onClick={addItem} className="gap-2">
                          <Plus className="h-4 w-4" />
                          إضافة
                        </Button>
                      </div>
                    </div>
                    {items.length > 0 && (
                      <div className="mt-4 space-y-3">
                        <h3 className="font-semibold text-sm">المنتجات المختارة</h3>
                        <div className="space-y-3">
                          {items.map((item) => (
                            <div
                              key={item.product_id}
                              className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/60 dark:ring-slate-700/50"
                            >
                              <span className="font-mono font-semibold">{item.product_code}</span>
                              <Input
                                type="number"
                                min={1}
                                className="w-20"
                                value={item.quantity}
                                onChange={(e) => {
                                  const q = Number(e.target.value) || 1;
                                  const avail = item.available_quantity ?? 999;
                                  if (q > avail) {
                                    toast.error(`المخزون: ${avail} قطعة`);
                                    return;
                                  }
                                  updateItem(item.product_id, "quantity", q);
                                }}
                              />
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                className="w-24"
                                value={item.unit_price}
                                onChange={(e) =>
                                  updateItem(
                                    item.product_id,
                                    "unit_price",
                                    Number(e.target.value) || 0
                                  )
                                }
                              />
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                className="w-20"
                                value={item.discount}
                                onChange={(e) =>
                                  updateItem(
                                    item.product_id,
                                    "discount",
                                    Number(e.target.value) || 0
                                  )
                                }
                              />
                              <span className="tabular-nums text-sm">
                                {(
                                  item.quantity * item.unit_price -
                                  (item.discount || 0)
                                ).toFixed(0)}{" "}
                                ج.م
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.product_id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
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
                                  const val = e.target.value.replace(/[^0-9.]/g, "");
                                  field.onChange(val === "" ? 0 : parseFloat(val) || 0);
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
                                  const val = e.target.value.replace(/[^0-9.]/g, "");
                                  field.onChange(val === "" ? 0 : parseFloat(val) || 0);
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
                                    <SelectItem key={m.value} value={m.value}>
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

                  <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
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

                  <div className="flex items-center gap-4 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/sales/invoices")}
                      className="h-12 px-6 rounded-xl border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ArrowLeft className="ml-2 h-5 w-5" />
                      رجوع للقائمة
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
