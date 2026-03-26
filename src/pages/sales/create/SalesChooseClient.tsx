import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronRight, User, ArrowRight } from "lucide-react";
import { SalesStepsStepper } from "@/components/custom/SalesStepsStepper";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { BranchesSelect } from "@/components/custom/BranchesSelect";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useGetClientQueryOptions } from "@/api/v2/clients/clients.hooks";
import { formatPhone } from "@/utils/formatPhone";
import type { TClientResponse } from "@/api/v2/clients/clients.types";

export default function SalesChooseClient() {
  const navigate = useNavigate();
  const [clientId, setClientId] = useState("");
  const [branchId, setBranchId] = useState("");

  const clientIdNum = clientId ? parseInt(clientId, 10) : 0;
  const { data: client } = useQuery({
    ...useGetClientQueryOptions(clientIdNum),
    enabled: clientIdNum > 0,
  });

  const clientData = client as TClientResponse | undefined;

  const handleContinue = () => {
    if (!clientId) {
      toast.error("يجب اختيار عميل");
      return;
    }
    navigate("/sales/invoices/create/choose-products", {
      state: {
        client_id: Number(clientId),
        branch_id: branchId ? Number(branchId) : undefined,
        client: clientData,
      },
    });
  };

  const clientName =
    clientData?.name ||
    [clientData?.first_name, clientData?.middle_name, clientData?.last_name]
      .filter(Boolean)
      .join(" ");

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
            currentStep={1}
            stepState={
              clientId
                ? {
                    2: {
                      client_id: Number(clientId),
                      branch_id: branchId ? Number(branchId) : undefined,
                      client: clientData,
                    },
                  }
                : undefined
            }
            allowNextStep={!!clientId}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            إنشاء فاتورة بيع جديدة
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            اختر العميل والفرع للمتابعة إلى اختيار المنتجات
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
                    <User className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                      الخطوة الأولى
                    </h2>
                    <p className="mt-1 text-sm text-white/90">
                      {clientData ? "تم اختيار العميل · المتابعة إلى المنتجات" : "اختر العميل والفرع"}
                    </p>
                  </div>
                </div>
              </div>

              {clientData && (
                <div className="border-b border-slate-200 dark:border-slate-700 p-6">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        العميل المختار
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {clientName || "—"}
                      </p>
                    </div>
                    {clientData.phones?.length ? (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          الهاتف
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                          {clientData.phones
                            .map((p) => formatPhone(p.phone, ""))
                            .filter(Boolean)
                            .join("، ") || "—"}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              <div className="p-6">
                <Button
                  onClick={handleContinue}
                  disabled={!clientId}
                  className="w-full h-12 rounded-xl bg-[#5170ff] hover:bg-[#4560e6] text-white font-semibold shadow-lg shadow-[#5170ff]/30 transition-all hover:shadow-xl hover:shadow-[#5170ff]/40 active:scale-[0.98] disabled:opacity-50"
                >
                  المتابعة إلى اختيار المنتجات
                  <ArrowRight className="mr-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1 space-y-6">
            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                    <User className="h-5 w-5 text-[#5170ff]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      الأساسيات
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      اختر العميل والفرع لإنشاء الفاتورة
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      العميل <span className="text-red-500">*</span>
                    </Label>
                    <ClientsSelect
                      value={clientId}
                      onChange={setClientId}
                      placeholder="اختر العميل"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      الفرع
                    </Label>
                    <BranchesSelect
                      value={branchId}
                      onChange={setBranchId}
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
