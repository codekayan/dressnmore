import { useState, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  FileText,
  Plus,
  Eye,
  Pencil,
  Printer,
  CreditCard,
} from "lucide-react";
import { useGetSalesInvoicesQuery } from "@/api/v2/sales/sales.hooks";
import type { TSalesInvoice } from "@/api/v2/sales/sales.types";
import { formatDate } from "@/utils/formatDate";
import CustomPagination from "@/components/custom/CustomPagination";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { BranchesSelect } from "@/components/custom/BranchesSelect";
import { EmployeesSelect } from "@/components/custom/EmployeesSelect";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import useDebounce from "@/hooks/useDebounce";
import { SalesInvoicePrintModal } from "./SalesInvoicePrintModal";

const PER_PAGE = 15;

export default function SalesInvoicesList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const page = Number(searchParams.get("page")) || 1;
  const [clientId, setClientId] = useState<string>("");
  const [branchId, setBranchId] = useState<string>("");
  const [employeeId, setEmployeeId] = useState<string>("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [selectedInvoiceIdForPrint, setSelectedInvoiceIdForPrint] = useState<number | null>(null);

  const debouncedClientId = useDebounce({ value: clientId, delay: 300 });

  const handlePrintInvoice = useCallback((inv: TSalesInvoice) => {
    setSelectedInvoiceIdForPrint(inv.id);
    setPrintModalOpen(true);
  }, []);

  const params = useMemo(
    () => ({
      page,
      per_page: PER_PAGE,
      client_id: debouncedClientId ? Number(debouncedClientId) : undefined,
      branch_id: branchId ? Number(branchId) : undefined,
      employee_id: employeeId ? Number(employeeId) : undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [page, debouncedClientId, branchId, employeeId, dateFrom, dateTo]
  );

  const { data, isPending } = useGetSalesInvoicesQuery(params);
  const invoices = data?.data ?? [];
  const totalPages = data?.total_pages ?? 1;
  const total = data?.total ?? 0;

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2 });

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="space-y-2 border-b border-border/80 bg-muted/20 px-6 py-5">
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="h-5 w-5" />
                </span>
                فواتير البيع
              </CardTitle>
              <Button
                onClick={() => navigate("/sales/choose-client")}
                className="ms-auto gap-2"
              >
                <Plus className="h-4 w-4" />
                إنشاء فاتورة
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters((p) => !p)}
              >
                {showFilters ? "إخفاء الفلاتر" : "عرض الفلاتر"}
              </Button>
            </div>
            <CardDescription>
              قائمة فواتير البيع — إنشاء، عرض، تعديل، طباعة، وتسجيل الدفعات
            </CardDescription>
          </CardHeader>

          {showFilters && (
            <CardContent className="grid gap-4 border-b border-border/80 bg-muted/10 px-6 py-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-2">
                <Label>العميل</Label>
                <ClientsSelect
                  value={clientId}
                  onChange={setClientId}
                  placeholder="جميع العملاء"
                  className="w-full"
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
                  value={employeeId}
                  onChange={setEmployeeId}
                  placeholder="جميع الموظفين"
                  className="w-full"
                />
              </div>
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
            </CardContent>
          )}

          <CardContent className="pt-0">
            <div className="table-responsive-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center">رقم الفاتورة</TableHead>
                    <TableHead className="text-center">العميل</TableHead>
                    <TableHead className="text-center">عدد المنتجات</TableHead>
                    <TableHead className="text-center">الإجمالي</TableHead>
                    <TableHead className="text-center">المدفوع</TableHead>
                    <TableHead className="text-center">المتبقي</TableHead>
                    <TableHead className="text-center">التاريخ</TableHead>
                    <TableHead className="text-center">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isPending ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={8}>
                          <Skeleton className="h-10 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : invoices.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="py-12 text-center text-muted-foreground"
                      >
                        لا توجد فواتير
                      </TableCell>
                    </TableRow>
                  ) : (
                    invoices.map((inv: TSalesInvoice) => (
                      <TableRow key={inv.id}>
                        <TableCell className="text-center font-mono">
                          {inv.invoice_number}
                        </TableCell>
                        <TableCell className="text-center">
                          {inv.client_name}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {inv.items_count}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {formatMoney(inv.total_amount)} ج.م
                        </TableCell>
                        <TableCell className="text-center tabular-nums text-emerald-600">
                          {formatMoney(inv.total_paid)} ج.م
                        </TableCell>
                        <TableCell className="text-center tabular-nums text-amber-600">
                          {formatMoney(inv.total_remaining)} ج.م
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {formatDate(inv.created_at)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                navigate(`/sales/invoices/${inv.id}`)
                              }
                              title="عرض"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                navigate(`/sales/invoices/${inv.id}/edit`)
                              }
                              title="تعديل"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handlePrintInvoice(inv)}
                              title="طباعة"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                            {inv.total_remaining > 0 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  navigate(`/sales/invoices/${inv.id}/payment`)
                                }
                                title="تسجيل دفعة"
                              >
                                <CreditCard className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>

          {!isPending && totalPages > 1 && (
            <CardContent className="border-t border-border/80 py-4">
              <CustomPagination
                totalElementsLabel="إجمالي الفواتير"
                totalElements={total}
                totalPages={totalPages}
                isLoading={isPending}
              />
            </CardContent>
          )}
        </Card>

        <SalesInvoicePrintModal
          invoiceId={selectedInvoiceIdForPrint}
          open={printModalOpen}
          onOpenChange={(open) => {
            setPrintModalOpen(open);
            if (!open) setSelectedInvoiceIdForPrint(null);
          }}
        />
      </div>
    </div>
  );
}
