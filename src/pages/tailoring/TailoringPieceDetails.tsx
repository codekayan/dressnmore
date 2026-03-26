import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  Scissors,
  Ruler,
  Calendar,
  ChevronRight,
  ArrowLeft,
  FileText,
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { TailoringStepsStepper } from "@/components/custom/TailoringStepsStepper";
import { DatePicker } from "@/components/custom/DatePicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TailoringChooseClientState } from "./TailoringChooseClient";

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
  piece_type: z.string().min(1, "نوع القطعة مطلوب"),
  measurements: z.string().optional(),
  fabric: z.string().optional(),
  notes: z.string().optional(),
  delivery_date: z.string().min(1, "موعد التسليم مطلوب"),
  price: z.number().min(0, "السعر مطلوب"),
  deposit: z.number().min(0).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export type TailoringPieceDetailsState = TailoringChooseClientState & {
  piece_type: string;
  measurements?: Record<string, number | string>;
  measurements_raw?: string;
  fabric?: string;
  notes?: string;
  delivery_date: string;
  price: number;
  deposit?: number;
};

export default function TailoringPieceDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const clientState = location.state as TailoringChooseClientState | null;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      piece_type: "",
      measurements: "",
      fabric: "",
      notes: "",
      delivery_date: "",
      price: 0,
      deposit: 0,
    },
  });

  useEffect(() => {
    if (!clientState?.client_id) {
      toast.error("يجب اختيار العميل أولاً");
      navigate("/tailoring/choose-client");
    }
  }, [clientState, navigate]);

  const onSubmit = form.handleSubmit((values) => {
    if (!clientState) return;
    const measurements: Record<string, number | string> = {};
    if (values.measurements?.trim()) {
      values.measurements.split("\n").forEach((line) => {
        const [key, val] = line.split(/[:\-=]/).map((s) => s.trim());
        if (key && val) measurements[key] = isNaN(Number(val)) ? val : Number(val);
      });
    }
    const state: TailoringPieceDetailsState = {
      ...clientState,
      piece_type: values.piece_type,
      measurements: Object.keys(measurements).length ? measurements : undefined,
      measurements_raw: values.measurements,
      fabric: values.fabric || undefined,
      notes: values.notes || undefined,
      delivery_date: values.delivery_date,
      price: values.price,
      deposit: values.deposit || undefined,
    };
    navigate("/tailoring/create-invoice", { state });
  });

  if (!clientState?.client_id) return null;

  const price = form.watch("price") ?? 0;
  const deposit = form.watch("deposit") ?? 0;
  const remaining = Math.max(0, price - deposit);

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
            currentStep={2}
            stepState={{ 1: clientState }}
            allowCurrentStepClick
          />
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">
          <aside className="w-full order-first lg:order-none lg:col-start-2 lg:row-start-1">
            <div className="sticky top-24 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-700 px-8 py-8">
                <div className="relative flex items-center gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md ring-1 ring-white/30">
                    <FileText className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                      ملخص الطلب
                    </h2>
                    <p className="mt-1 text-sm text-white/90">
                      تفاصيل القطعة والسعر
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 px-6 py-6">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    السعر
                  </span>
                  <span className="text-xl font-bold text-emerald-600 tabular-nums">
                    {price.toFixed(0)} ج.م
                  </span>
                </div>
                {deposit > 0 && (
                  <>
                    <div className="flex justify-between items-baseline">
                      <span className="text-slate-600 dark:text-slate-400">
                        العربون
                      </span>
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

              <div className="p-6 border-t border-slate-200 dark:border-slate-700">
                <Button
                  type="button"
                  onClick={onSubmit}
                  className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold shadow-lg shadow-emerald-500/30"
                >
                  التالي: المراجعة والحفظ
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full h-10 rounded-xl mt-2"
                  onClick={() =>
                    navigate("/tailoring/choose-client", { state: clientState })
                  }
                >
                  <ArrowLeft className="ml-2 h-4 w-4" />
                  رجوع
                </Button>
              </div>
            </div>
          </aside>

          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-8 py-6">
                <div className="flex items-center gap-5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
                    <Ruler className="h-7 w-7 text-emerald-600" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      تفاصيل القطعة
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      نوع القطعة، المقاسات، القماش، الملاحظات وموعد التسليم
                    </p>
                  </div>
                </div>
              </div>

              <Form {...form}>
                <form onSubmit={onSubmit} className="p-8 space-y-6">
                  <section className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50 space-y-4">
                    <div className="flex items-center gap-3">
                      <Scissors className="h-5 w-5 text-emerald-600" />
                      <h2 className="font-bold text-slate-900 dark:text-slate-100">
                        نوع القطعة والمقاسات
                      </h2>
                    </div>

                    <FormField
                      control={form.control}
                      name="piece_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>نوع القطعة *</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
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
                            <Input
                              {...field}
                              placeholder="نوع أو لون القماش"
                            />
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
                  </section>

                  <section className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50 space-y-4">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-emerald-600" />
                      <h2 className="font-bold text-slate-900 dark:text-slate-100">
                        موعد التسليم والسعر
                      </h2>
                    </div>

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
                                {...field}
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
                  </section>

                  <div className="flex items-center gap-4 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/tailoring/invoices")}
                      className="h-12 px-6 rounded-xl"
                    >
                      إلغاء
                    </Button>
                    <Button
                      type="submit"
                      className="h-12 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold"
                    >
                      التالي: المراجعة والحفظ
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
