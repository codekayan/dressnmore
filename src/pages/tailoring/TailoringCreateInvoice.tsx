import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  User,
  FileText,
  Loader2,
  CheckCircle,
  ChevronRight,
  Scissors,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TailoringStepsStepper } from "@/components/custom/TailoringStepsStepper";
import { useMutation } from "@tanstack/react-query";
import { useCreateTailoringInvoiceMutationOptions } from "@/api/v2/tailoring/tailoring.hooks";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import type { TailoringPieceDetailsState } from "./TailoringPieceDetails";

export default function TailoringCreateInvoice() {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as TailoringPieceDetailsState | null;

  const createMutation = useMutation(
    useCreateTailoringInvoiceMutationOptions()
  );

  useEffect(() => {
    if (!locationState?.client_id || !locationState?.piece_type) {
      toast.error("يجب اختيار العميل وتفاصيل القطعة أولاً");
      navigate("/tailoring/choose-client");
    }
  }, [locationState, navigate]);

  const handleSubmit = () => {
    if (!locationState) return;
    createMutation.mutate(
      {
        client_id: locationState.client_id,
        piece_type: locationState.piece_type,
        measurements: locationState.measurements,
        fabric: locationState.fabric,
        notes: locationState.notes,
        delivery_date: locationState.delivery_date,
        price: locationState.price,
        deposit: locationState.deposit,
      },
      {
        onSuccess: (invoice) => {
          if (invoice) {
            toast.success("تم إنشاء فاتورة التفصيل بنجاح");
            navigate(`/tailoring/invoices/${invoice.id}`);
          }
        },
      }
    );
  };

  if (!locationState?.client_id || !locationState?.piece_type) return null;

  const client = locationState.client;
  const price = locationState.price;
  const deposit = locationState.deposit ?? 0;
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
            currentStep={3}
            stepState={{ 1: locationState, 2: locationState }}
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
                      ملخص الفاتورة
                    </h2>
                    <p className="mt-1 text-sm text-white/90">
                      مراجعة نهائية قبل الحفظ
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-b border-slate-200 dark:border-slate-700">
                <div className="px-6 py-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      نوع القطعة
                    </span>
                    <span className="font-semibold">
                      {locationState.piece_type}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      موعد التسليم
                    </span>
                    <span className="font-semibold">
                      {locationState.delivery_date
                        ? format(
                            new Date(locationState.delivery_date),
                            "d MMM yyyy",
                            { locale: ar }
                          )
                        : "—"}
                    </span>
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
                  onClick={handleSubmit}
                  disabled={createMutation.isPending}
                  className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold shadow-lg shadow-emerald-500/30 disabled:opacity-70"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="ml-2 h-5 w-5" />
                      حفظ الفاتورة
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full h-10 rounded-xl mt-2"
                  onClick={() =>
                    navigate("/tailoring/piece-details", { state: locationState })
                  }
                >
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
                    <Scissors className="h-7 w-7 text-emerald-600" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      المراجعة النهائية
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      تأكد من صحة البيانات قبل الحفظ
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <section className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                  <div className="flex items-center gap-3 mb-4">
                    <User className="h-5 w-5 text-emerald-600" />
                    <h2 className="font-bold text-slate-900 dark:text-slate-100">
                      بيانات العميل
                    </h2>
                  </div>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">الاسم</dt>
                      <dd className="font-semibold">
                        {client?.name ?? "—"}
                      </dd>
                    </div>
                    {(client as { phones?: { phone?: string }[] })?.phones?.[0]?.phone && (
                      <div className="flex justify-between">
                        <dt className="text-slate-500">الهاتف</dt>
                        <dd className="font-semibold">
                          {(client as { phones?: { phone?: string }[] }).phones?.[0]?.phone}
                        </dd>
                      </div>
                    )}
                    {(client as { address?: { address?: string } })?.address?.address && (
                      <div className="flex justify-between">
                        <dt className="text-slate-500">العنوان</dt>
                        <dd className="font-semibold">
                          {(client as { address?: { address?: string } }).address?.address}
                        </dd>
                      </div>
                    )}
                  </dl>
                </section>

                <section className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                  <h2 className="font-bold text-slate-900 dark:text-slate-100 mb-4">
                    تفاصيل الطلب
                  </h2>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">نوع القطعة</dt>
                      <dd className="font-semibold">{locationState.piece_type}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">موعد التسليم</dt>
                      <dd className="font-semibold">
                        {locationState.delivery_date
                          ? format(
                              new Date(locationState.delivery_date),
                              "d MMM yyyy",
                              { locale: ar }
                            )
                          : "—"}
                      </dd>
                    </div>
                    {locationState.fabric && (
                      <div className="flex justify-between">
                        <dt className="text-slate-500">القماش</dt>
                        <dd className="font-semibold">{locationState.fabric}</dd>
                      </div>
                    )}
                    {locationState.notes && (
                      <div>
                        <dt className="text-slate-500 mb-1">الملاحظات</dt>
                        <dd className="font-semibold text-slate-800 dark:text-slate-200">
                          {locationState.notes}
                        </dd>
                      </div>
                    )}
                    {locationState.measurements &&
                      Object.keys(locationState.measurements).length > 0 && (
                        <div>
                          <dt className="text-slate-500 mb-2">المقاسات</dt>
                          <dd className="space-y-1">
                            {Object.entries(locationState.measurements).map(
                              ([k, v]) => (
                                <div
                                  key={k}
                                  className="flex justify-between text-sm"
                                >
                                  <span>{k}</span>
                                  <span className="font-mono">{String(v)}</span>
                                </div>
                              )
                            )}
                          </dd>
                        </div>
                      )}
                  </dl>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
