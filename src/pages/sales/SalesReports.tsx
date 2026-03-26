import { useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FileBarChart,
  TrendingUp,
  FileText,
  DollarSign,
  ShoppingCart,
  ArrowRight,
  Calendar,
  Package,
  UserCircle,
} from "lucide-react";
import { useGetSalesReportSummaryQuery } from "@/api/v2/sales/sales.hooks";
import { useGetSalesInvoicesQuery } from "@/api/v2/sales/sales.hooks";
import { BranchesSelect } from "@/components/custom/BranchesSelect";
import { EmployeesSelect } from "@/components/custom/EmployeesSelect";

type ReportType = "main" | "daily" | "products" | "by-employee";

export default function SalesReports() {
  const navigate = useNavigate();
  const location = useLocation();
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const lastSegment = pathSegments[pathSegments.length - 1];
  const reportType: ReportType =
    lastSegment === "reports" || !lastSegment
      ? "main"
      : ["daily", "products", "by-employee"].includes(lastSegment)
        ? (lastSegment as Exclude<ReportType, "main">)
        : "main";
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [branchId, setBranchId] = useState("");
  const [employeeId, setEmployeeId] = useState("");

  const params = useMemo(
    () => ({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      branch_id: branchId ? Number(branchId) : undefined,
      employee_id: employeeId ? Number(employeeId) : undefined,
    }),
    [dateFrom, dateTo, branchId, employeeId]
  );

  const { data, isPending } = useGetSalesReportSummaryQuery(params);
  const invoiceParams = useMemo(() => {
    const base = { per_page: 200 };
    if (reportType === "daily") {
      return {
        ...base,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      };
    }
    if (reportType === "products") {
      return {
        ...base,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        branch_id: branchId ? Number(branchId) : undefined,
      };
    }
    if (reportType === "by-employee") {
      return {
        ...base,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        branch_id: branchId ? Number(branchId) : undefined,
        employee_id: employeeId ? Number(employeeId) : undefined,
      };
    }
    return undefined;
  }, [reportType, dateFrom, dateTo, branchId, employeeId]);
  const { data: invoicesData } = useGetSalesInvoicesQuery(
    reportType !== "main" ? invoiceParams : undefined
  );
  const invoices = invoicesData?.data ?? [];

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2 });

  const formatDateStr = (s: string) => {
    try {
      const d = new Date(s);
      return isNaN(d.getTime()) ? s : d.toLocaleDateString("ar-EG");
    } catch {
      return s;
    }
  };

  const handleBackToReports = () => navigate("/sales/reports");

  const cards = [
    {
      key: "total_sales",
      label: "إجمالي المبيعات",
      value: formatMoney(data?.total_sales ?? 0) + " ج.م",
      icon: DollarSign,
      bgClass: "bg-[#5170ff]/10",
      iconClass: "text-[#5170ff]",
    },
    {
      key: "invoices_count",
      label: "عدد الفواتير",
      value: data?.invoices_count ?? 0,
      icon: FileText,
      bgClass: "bg-blue-500/10",
      iconClass: "text-blue-600",
    },
    {
      key: "average",
      label: "متوسط قيمة الفاتورة",
      value: formatMoney(data?.average_invoice_value ?? 0) + " ج.م",
      icon: TrendingUp,
      bgClass: "bg-emerald-500/10",
      iconClass: "text-emerald-600",
    },
  ];

  const reportTitles: Record<Exclude<ReportType, "main">, string> = {
    daily: "المبيعات اليومية",
    products: "المنتجات الأكثر مبيعاً",
    "by-employee": "المبيعات حسب الموظف",
  };

  if (reportType !== "main") {
    const dailyGrouped = invoices.reduce(
      (acc, inv) => {
        const date = inv.created_at?.split("T")[0] ?? "غير معروف";
        if (!acc[date]) acc[date] = { total: 0, count: 0 };
        acc[date].total += inv.total_amount;
        acc[date].count += 1;
        return acc;
      },
      {} as Record<string, { total: number; count: number }>
    );
    const productMap = invoices.reduce(
      (acc, inv) => {
        (inv.items ?? []).forEach((item) => {
          const key = item.product_code || `P-${item.product_id}`;
          if (!acc[key]) acc[key] = { qty: 0, revenue: 0 };
          acc[key].qty += item.quantity;
          acc[key].revenue += item.total;
        });
        return acc;
      },
      {} as Record<string, { qty: number; revenue: number }>
    );
    const employeeMap = invoices.reduce(
      (acc, inv) => {
        const key = inv.employee_name || inv.employee_id?.toString() || "غير محدد";
        if (!acc[key]) acc[key] = { total: 0, count: 0 };
        acc[key].total += inv.total_amount;
        acc[key].count += 1;
        return acc;
      },
      {} as Record<string, { total: number; count: number }>
    );

    const dailyEntries = Object.entries(dailyGrouped).sort(
      ([a], [b]) => b.localeCompare(a)
    );
    const productEntries = Object.entries(productMap).sort(
      ([, a], [, b]) => b.revenue - a.revenue
    );
    const employeeEntries = Object.entries(employeeMap).sort(
      ([, a], [, b]) => b.total - a.total
    );

    return (
      <div dir="rtl" className="min-h-0 w-full flex-1">
        <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToReports}
              className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm font-medium hover:bg-muted transition-colors"
            >
              <ArrowRight className="h-4 w-4" />
              رجوع لتقارير المبيعات
            </button>
          </div>
          <Card className="overflow-hidden rounded-xl border shadow-sm">
            <CardHeader className="border-b border-border/80 bg-muted/20 px-6 py-5">
              <CardTitle className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#5170ff]/10 text-[#5170ff]">
                  {reportType === "daily" && <Calendar className="h-5 w-5" />}
                  {reportType === "products" && <Package className="h-5 w-5" />}
                  {reportType === "by-employee" && <UserCircle className="h-5 w-5" />}
                </span>
                {reportTitles[reportType]}
              </CardTitle>
              <CardDescription>
                {reportType === "daily" && "تفصيل المبيعات حسب اليوم"}
                {reportType === "products" && "ترتيب المنتجات حسب المبيعات"}
                {reportType === "by-employee" && "تفصيل المبيعات لكل موظف"}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {reportType === "daily" && (
                <div className="mb-6 grid gap-4 rounded-lg border border-border/80 bg-muted/10 p-4 sm:grid-cols-2">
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
                </div>
              )}
              {reportType === "products" && (
                <div className="mb-6 grid gap-4 rounded-lg border border-border/80 bg-muted/10 p-4 sm:grid-cols-3">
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
                      className="w-full"
                    />
                  </div>
                </div>
              )}
              {reportType === "by-employee" && (
                <div className="mb-6 grid gap-4 rounded-lg border border-border/80 bg-muted/10 p-4 sm:grid-cols-2 lg:grid-cols-4">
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
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>الموظف</Label>
                    <EmployeesSelect
                      params={{ per_page: 20 }}
                      multi={false}
                      value={employeeId}
                      onChange={setEmployeeId}
                      className="w-full"
                    />
                  </div>
                </div>
              )}
              {reportType === "daily" && (
                <div className="table-responsive-wrapper">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-[#5170ff]/10 hover:bg-[#5170ff]/10">
                        <TableHead className="text-center font-semibold">التاريخ</TableHead>
                        <TableHead className="text-center font-semibold">عدد الفواتير</TableHead>
                        <TableHead className="text-center font-semibold">الإجمالي</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dailyEntries.map(([date, { total, count }], idx) => (
                        <TableRow
                          key={date}
                          className={idx % 2 === 0 ? "bg-muted/30" : ""}
                        >
                          <TableCell className="text-center font-medium">
                            {formatDateStr(date)}
                          </TableCell>
                          <TableCell className="text-center tabular-nums">
                            {count}
                          </TableCell>
                          <TableCell className="text-center tabular-nums font-semibold text-[#5170ff]">
                            {formatMoney(total)} ج.م
                          </TableCell>
                        </TableRow>
                      ))}
                      {dailyEntries.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="py-12 text-center text-muted-foreground"
                          >
                            لا توجد بيانات
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
              {reportType === "products" && (
                <div className="table-responsive-wrapper">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-[#5170ff]/10 hover:bg-[#5170ff]/10">
                        <TableHead className="text-center font-semibold">كود المنتج</TableHead>
                        <TableHead className="text-center font-semibold">الكمية المباعة</TableHead>
                        <TableHead className="text-center font-semibold">إجمالي المبيعات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {productEntries.map(([code, { qty, revenue }], idx) => (
                        <TableRow
                          key={code}
                          className={idx % 2 === 0 ? "bg-muted/30" : ""}
                        >
                          <TableCell className="text-center font-mono font-medium">
                            {code}
                          </TableCell>
                          <TableCell className="text-center tabular-nums">
                            {qty}
                          </TableCell>
                          <TableCell className="text-center tabular-nums font-semibold text-[#5170ff]">
                            {formatMoney(revenue)} ج.م
                          </TableCell>
                        </TableRow>
                      ))}
                      {productEntries.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="py-12 text-center text-muted-foreground"
                          >
                            لا توجد بيانات
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
              {reportType === "by-employee" && (
                <div className="table-responsive-wrapper">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-[#5170ff]/10 hover:bg-[#5170ff]/10">
                        <TableHead className="text-center font-semibold">الموظف</TableHead>
                        <TableHead className="text-center font-semibold">عدد الفواتير</TableHead>
                        <TableHead className="text-center font-semibold">إجمالي المبيعات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employeeEntries.map(([name, { total, count }], idx) => (
                        <TableRow
                          key={name}
                          className={idx % 2 === 0 ? "bg-muted/30" : ""}
                        >
                          <TableCell className="text-center font-medium">
                            {name}
                          </TableCell>
                          <TableCell className="text-center tabular-nums">
                            {count}
                          </TableCell>
                          <TableCell className="text-center tabular-nums font-semibold text-[#5170ff]">
                            {formatMoney(total)} ج.م
                          </TableCell>
                        </TableRow>
                      ))}
                      {employeeEntries.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="py-12 text-center text-muted-foreground"
                          >
                            لا توجد بيانات
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="space-y-2 border-b border-border/80 bg-gradient-to-br from-[#5170ff]/5 via-blue-500/5 to-slate-500/5 px-6 py-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5170ff]/15 ring-1 ring-[#5170ff]/20">
                <ShoppingCart className="h-8 w-8 text-[#5170ff]" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
                  <FileBarChart className="h-6 w-6 text-[#5170ff]" />
                  تقارير المبيعات
                </CardTitle>
                <CardDescription className="mt-1 text-base">
                  إجمالي المبيعات، عدد الفواتير، ومتوسط قيمة الفاتورة مع فلاتر التاريخ والفرع والموظف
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
              <div className="space-y-2">
                <Label>الموظف</Label>
                <EmployeesSelect
                  params={{ per_page: 20 }}
                  multi={false}
                  value={employeeId}
                  onChange={setEmployeeId}
                />
              </div>
            </div>

            {isPending ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-36 rounded-2xl border bg-muted/30 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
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
                              c.key === "total_sales" || c.key === "average"
                                ? "text-[#5170ff]"
                                : ""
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

        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="border-b bg-muted/10 px-6 py-5">
            <CardTitle className="text-lg">تقارير إضافية</CardTitle>
            <CardDescription>
              تقارير تفصيلية للمبيعات
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card
                className="cursor-pointer transition-all hover:shadow-md hover:border-[#5170ff]/30"
                onClick={() => navigate("/sales/reports/daily")}
              >
                <CardContent className="pt-6">
                  <p className="font-semibold">المبيعات اليومية</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    تفصيل المبيعات حسب اليوم
                  </p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer transition-all hover:shadow-md hover:border-[#5170ff]/30"
                onClick={() => navigate("/sales/reports/products")}
              >
                <CardContent className="pt-6">
                  <p className="font-semibold">المنتجات الأكثر مبيعاً</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    ترتيب المنتجات حسب المبيعات
                  </p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer transition-all hover:shadow-md hover:border-[#5170ff]/30"
                onClick={() => navigate("/sales/reports/by-employee")}
              >
                <CardContent className="pt-6">
                  <p className="font-semibold">المبيعات حسب الموظف</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    تفصيل المبيعات لكل موظف
                  </p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
