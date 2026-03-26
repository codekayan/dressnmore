import { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  FileBarChart,
  Package,
  CheckCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Scissors,
} from "lucide-react";
import { useGetTailoringReportSummaryQuery } from "@/api/v2/tailoring/tailoring.hooks";
import { BranchesSelect } from "@/components/custom/BranchesSelect";

export default function TailoringReports() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [branchId, setBranchId] = useState("");

  const params = useMemo(
    () => ({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      branch_id: branchId ? Number(branchId) : undefined,
    }),
    [dateFrom, dateTo, branchId]
  );

  const { data, isPending } = useGetTailoringReportSummaryQuery(params);

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2 });

  const cards = [
    {
      key: "total_orders",
      label: "عدد طلبات التفصيل",
      value: data?.total_orders ?? 0,
      icon: Package,
      color: "emerald",
      bgClass: "bg-emerald-500/10",
      iconClass: "text-emerald-600",
    },
    {
      key: "ready_orders",
      label: "الطلبات الجاهزة",
      value: data?.ready_orders ?? 0,
      icon: CheckCircle,
      color: "blue",
      bgClass: "bg-blue-500/10",
      iconClass: "text-blue-600",
    },
    {
      key: "late_orders",
      label: "الطلبات المتأخرة",
      value: data?.late_orders ?? 0,
      icon: AlertTriangle,
      color: "amber",
      bgClass: "bg-amber-500/10",
      iconClass: "text-amber-600",
    },
    {
      key: "in_progress_orders",
      label: "الطلبات قيد التنفيذ",
      value: data?.in_progress_orders ?? 0,
      icon: Clock,
      color: "slate",
      bgClass: "bg-slate-500/10",
      iconClass: "text-slate-600",
    },
    {
      key: "total_revenue",
      label: "الإيرادات من التفصيل",
      value: formatMoney(data?.total_revenue ?? 0) + " ج.م",
      icon: TrendingUp,
      color: "emerald",
      bgClass: "bg-emerald-500/10",
      iconClass: "text-emerald-600",
      isMoney: true,
    },
  ];

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="space-y-2 border-b border-border/80 bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-slate-500/5 px-6 py-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-500/20">
                <Scissors className="h-8 w-8 text-emerald-600" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
                  <FileBarChart className="h-6 w-6 text-emerald-600" />
                  تقارير التفصيل
                </CardTitle>
                <CardDescription className="mt-1 text-base">
                  إحصائيات شاملة لطلبات التفصيل: العدد، الجاهزة، المتأخرة، قيد التنفيذ والإيرادات
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label>من تاريخ</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>إلى تاريخ</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>الفرع</Label>
                <BranchesSelect
                  value={branchId}
                  onChange={setBranchId}
                  placeholder="جميع الفروع"
                />
              </div>
            </div>

            {isPending ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {cards.map((c) => (
                  <div
                    key={c.key}
                    className="h-36 rounded-2xl border bg-muted/30 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {cards.map((c) => (
                  <Card
                    key={c.key}
                    className={`overflow-hidden rounded-2xl border shadow-sm transition-all hover:shadow-md ${c.bgClass}`}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${c.bgClass} ${c.iconClass}`}
                        >
                          <c.icon className="h-6 w-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                            {c.label}
                          </p>
                          <p
                            className={`mt-1 text-2xl font-bold tabular-nums ${
                              c.isMoney ? "text-emerald-600" : ""
                            }`}
                          >
                            {c.value}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
