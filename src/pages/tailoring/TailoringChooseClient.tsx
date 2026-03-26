import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  User,
  ChevronRight,
  Scissors,
  Ruler,
  Calendar,
  ArrowLeft,
  Loader2,
  CheckCircle,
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
import { TailoringStepsStepper } from "@/components/custom/TailoringStepsStepper";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { DatePicker } from "@/components/custom/DatePicker";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useGetClientQueryOptions } from "@/api/v2/clients/clients.hooks";
import { useCreateTailoringInvoiceMutationOptions } from "@/api/v2/tailoring/tailoring.hooks";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

const PIECE_TYPES = [
  "بدلة",
  "بنطلون",
  "قميص",
  "جاكيت",
  "عباية",
  "فساتين",
  "معطف",
  "أخرى",
];

const formSchema = z.object({
  client_id: z.string().min(1, "العميل مطلوب"),
  piece_type: z.string().min(1, "نوع القطعة مطلوب"),
  measurements: z.string().optional(),
  fabric: z.string().optional(),
  notes: z.string().optional(),
  delivery_date: z.string().min(1, "موعد التسليم مطلوب"),
  price: z.number().min(0, "السعر مطلوب"),
  deposit: z.number().min(0).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export type TailoringChooseClientState = {
  client_id: number;
  client_name?: string;
  client?: { name?: string; first_name?: string; middle_name?: string; last_name?: string };
};

export default function TailoringChooseClient() {
  const navigate = useNavigate();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      client_id: "",
      piece_type: "",
      measurements: "",
      fabric: "",
      notes: "",
      delivery_date: "",
      price: 0,
      deposit: 0,
    },
  });

  const clientId = form.watch("client_id");
  const pieceType = form.watch("piece_type");
  const price = form.watch("price") ?? 0;
  const deposit = form.watch("deposit") ?? 0;
  const remaining = Math.max(0, price - deposit);

  const { data: clientData } = useQuery({
    ...useGetClientQueryOptions(Number(clientId)),
    enabled: !!clientId,
  });
  const client = clientData;

  const createMutation = useMutation(
    useCreateTailoringInvoiceMutationOptions()
  );

  const currentStep =
    client && pieceType ? 3 : client ? 2 : 1;

  const handleCreateInvoice = form.handleSubmit((values) => {
    const measurements: Record<string, number | string> = {};
    if (values.measurements?.trim()) {
      values.measurements.split("\n").forEach((line) => {
        const [key, val] = line.split(/[:\-=]/).map((s) => s.trim());
        if (key && val) measurements[key] = isNaN(Number(val)) ? val : Number(val);
      });
    }
    createMutation.mutate(
      {
        client_id: Number(values.client_id),
        piece_type: values.piece_type,
        measurements: Object.keys(measurements).length ? measurements : undefined,
        fabric: values.fabric || undefined,
        notes: values.notes || undefined,
        delivery_date: values.delivery_date,
        price: values.price,
        deposit: values.deposit || undefined,
      },
      {
        onSuccess: (invoice) => {
          if (invoice) {
            toast.success("تم إنشاء فاتورة التفصيل بنجاح");
            navigate(`/tailoring/invoices/${invoice.id}`);
          }
        },
        onError: (error: unknown) => {
          toast.error("خطأ في إنشاء الفاتورة", {
            description: (error as { message?: string })?.message,
          });
        },
      }
    );
  });

  const stepState = client
    ? {
        1: { client_id: Number(clientId), client },
        2: {
          client_id: Number(clientId),
          client,
          piece_type: pieceType,
          delivery_date: form.getValues("delivery_date"),
          price: form.getValues("price"),
          deposit: form.getValues("deposit"),
        },
        3: {
          client_id: Number(clientId),
          client,
          piece_type: pieceType,
          delivery_date: form.getValues("delivery_date"),
          price: form.getValues("price"),
          deposit: form.getValues("deposit"),
        },
      }
    : undefined;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[linear-gradient(180deg,hsl(152_40%_98%)_0%,hsl(152_30%_96%)_100%)] dark:bg-slate-950"
    >
      <div className="w-full space-y-8 py-8 px-4 lg:px-8">
        <nav className="flex items-center gap-2 text-sm">
          <Link
            to="/tailoring/invoices"
            className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 transition-colors font-medium"
          >
            فواتير التفصيل
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-semibold">
            إنشاء فاتورة تفصيل جديدة
          </span>
        </nav>

        <div className="sticky top-0 z-20 -mx-4 -mt-8 px-4 pt-8 pb-4 lg:-mx-8 lg:px-8 lg:pt-8 lg:pb-4 bg-[linear-gradient(180deg,hsl(152_40%_98%)_0%,hsl(152_30%_96%)_100%)] dark:bg-slate-950">
          <TailoringStepsStepper
            currentStep={currentStep}
            stepState={stepState}
            allowCurrentStepClick={!!pieceType}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            إنشاء فاتورة تفصيل جديدة
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            اختر العميل، أدخل تفاصيل القطعة والمقاسات، ثم أنشئ الفاتورة من نفس الصفحة
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">
          {/* Aside panel */}
          <aside className="w-full order-first lg:order-none lg:col-start-2 lg:row-start-1">
            <div className="sticky top-24 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] ring-1 ring-slate-200/80 dark:ring-slate-700/60">
              <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 px-8 py-8">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.06\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-60" />
                <div className="relative flex items-center gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-sm ring-1 ring-white/40 shadow-lg">
                    <Scissors className="h-8 w-8 text-white drop-shadow-sm" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-white drop-shadow-sm">
                      ملخص الطلب
                    </h2>
                    <p className="mt-1 text-sm text-white/95">
                      {pieceType ? `${pieceType} · ${price.toFixed(0)} ج.م` : "أدخل التفاصيل أدناه"}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col">
                <div className="border-b border-slate-200 dark:border-slate-700">
                  <div className="px-6 py-4 space-y-2">
                    {pieceType && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500 dark:text-slate-400">نوع القطعة</span>
                        <span className="font-semibold">{pieceType}</span>
                      </div>
                    )}
                    {form.watch("delivery_date") && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500 dark:text-slate-400">موعد التسليم</span>
                        <span className="font-semibold">
                          {format(
                            new Date(form.watch("delivery_date")),
                            "d MMM yyyy",
                            { locale: ar }
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 px-6 py-6">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">السعر</span>
                    <span className="text-xl font-bold text-emerald-600 tabular-nums">
                      {price.toFixed(0)} ج.م
                    </span>
                  </div>
                  {deposit > 0 && (
                    <>
                      <div className="flex justify-between items-baseline">
                        <span className="text-slate-600 dark:text-slate-400">العربون</span>
                        <span className="tabular-nums">{deposit.toFixed(0)} ج.م</span>
                      </div>
                      <div className="flex justify-between items-baseline border-t pt-3">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          المتبقي
                        </span>
                        <span className="font-bold tabular-nums">
                          {remaining.toFixed(0)} ج.م
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <div className="flex flex-col gap-3 p-6 border-t border-slate-200 dark:border-slate-700">
                  <Button
                    onClick={handleCreateInvoice}
                    disabled={
                      !clientId ||
                      !pieceType ||
                      !form.watch("delivery_date") ||
                      price <= 0 ||
                      createMutation.isPending
                    }
                    className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
                  >
                    {createMutation.isPending ? (
                      <>
                        <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                        جاري الحفظ...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="ml-2 h-5 w-5" />
                        إنشاء الفاتورة
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </aside>

          {/* Main card */}
          <Card className="overflow-hidden rounded-3xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] ring-1 ring-slate-200/80 dark:ring-slate-700/60 lg:col-start-1 lg:row-start-1">
            <CardHeader className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-8 py-6">
              <CardTitle className="flex items-center gap-4 text-xl text-slate-900 dark:text-slate-100">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
                  <Scissors className="h-7 w-7 text-emerald-600" />
                </div>
                <div>
                  <span>كل خطوات إنشاء فاتورة التفصيل</span>
                  <CardDescription className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-normal">
                    اختر العميل، أدخل تفاصيل القطعة والمقاسات والسعر من نفس البطاقة.
                  </CardDescription>
                </div>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-8 space-y-8">
              <Form {...form}>
                <form onSubmit={handleCreateInvoice} className="space-y-8">
                  <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                        <User className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          العميل
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          اختر العميل لإصدار فاتورة التفصيل
                        </p>
                      </div>
                    </div>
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
                  </section>

                  <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                        <Ruler className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          تفاصيل القطعة
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          نوع القطعة، المقاسات، القماش والملاحظات
                        </p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="piece_type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>نوع القطعة *</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="اختر نوع القطعة" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {PIECE_TYPES.map((t) => (
                                  <SelectItem key={t} value={t}>
                                    {t}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="measurements"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>المقاسات (اختياري)</FormLabel>
                            <FormControl>
                              <Textarea
                                {...field}
                                placeholder="مثال:&#10;الصدر: 100&#10;الوسط: 85&#10;الكم: 60"
                                rows={5}
                                className="font-mono text-sm"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="fabric"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>القماش (اختياري)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="نوع أو لون القماش" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>الملاحظات (اختياري)</FormLabel>
                            <FormControl>
                              <Textarea
                                {...field}
                                placeholder="ملاحظات إضافية للطلب"
                                rows={3}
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
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                        <Calendar className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          موعد التسليم والسعر
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          حدد موعد التسليم والسعر والعربون
                        </p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="delivery_date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>موعد التسليم *</FormLabel>
                            <FormControl>
                              <DatePicker
                                value={field.value ? new Date(field.value) : undefined}
                                onChange={(d) =>
                                  field.onChange(d ? d.toISOString().slice(0, 10) : "")
                                }
                                placeholder="اختر التاريخ"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>السعر (ج.م) *</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={field.value ?? ""}
                                  onChange={(e) =>
                                    field.onChange(Number(e.target.value) || 0)
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="deposit"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>العربون (ج.م)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={field.value ?? ""}
                                  onChange={(e) =>
                                    field.onChange(Number(e.target.value) || 0)
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </section>

                  <div className="flex items-center gap-4 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/tailoring/invoices")}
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
