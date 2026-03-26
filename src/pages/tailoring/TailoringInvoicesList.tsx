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
} from "lucide-react";
import { useGetTailoringInvoicesQuery } from "@/api/v2/tailoring/tailoring.hooks";
import {
  type TTailoringInvoice,
  type TTailoringOrderStatus,
  TAILORING_STATUS_LABELS,
} from "@/api/v2/tailoring/tailoring.types";
import { formatDate } from "@/utils/formatDate";
import CustomPagination from "@/components/custom/CustomPagination";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import useDebounce from "@/hooks/useDebounce";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { TailoringInvoicePrintModal } from "./TailoringInvoicePrintModal";

const PER_PAGE = 15;

export default function TailoringInvoicesList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const page = Number(searchParams.get("page")) || 1;
  const [clientId, setClientId] = useState("");
  const [status, setStatus] = useState<TTailoringOrderStatus | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [selectedInvoiceIdForPrint, setSelectedInvoiceIdForPrint] = useState<
    number | null
  >(null);

  const debouncedClientId = useDebounce({ value: clientId, delay: 300 });

  const handlePrintInvoice = useCallback((inv: TTailoringInvoice) => {
    setSelectedInvoiceIdForPrint(inv.id);
    setPrintModalOpen(true);
  }, []);

  const params = useMemo(
    () => ({
      page,
      per_page: PER_PAGE,
      client_id: debouncedClientId ? Number(debouncedClientId) : undefined,
      status: (status || undefined) as TTailoringOrderStatus | undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [page, debouncedClientId, status, dateFrom, dateTo]
  );

  const { data, isPending } = useGetTailoringInvoicesQuery(params);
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
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <FileText className="h-5 w-5" />
                </span>
                فواتير التفصيل
              </CardTitle>
              <Button
                onClick={() => navigate("/tailoring/choose-client")}
                className="ms-auto gap-2 bg-emerald-500 hover:bg-emerald-600"
              >
                <Plus className="h-4 w-4" />
                إنشاء فاتورة تفصيل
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
              قائمة فواتير التفصيل — إنشاء، عرض، تعديل، طباعة
            </CardDescription>
          </CardHeader>

          {showFilters && (
            <CardContent className="grid gap-4 border-b border-border/80 bg-muted/10 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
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
                <Label>الحالة</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus((v ?? "") as TTailoringOrderStatus | "")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="جميع الحالات" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">جميع الحالات</SelectItem>
                    {Object.entries(TAILORING_STATUS_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                    <TableHead className="text-center">نوع القطعة</TableHead>
                    <TableHead className="text-center">تاريخ التسليم</TableHead>
                    <TableHead className="text-center">الحالة</TableHead>
                    <TableHead className="text-center">السعر</TableHead>
                    <TableHead className="text-center">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isPending ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={7}>
                          <Skeleton className="h-10 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : invoices.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-12 text-center text-muted-foreground"
                      >
                        لا توجد فواتير تفصيل
                      </TableCell>
                    </TableRow>
                  ) : (
                    invoices.map((inv: TTailoringInvoice) => (
                      <TableRow key={inv.id}>
                        <TableCell className="text-center font-mono">
                          {inv.invoice_number}
                        </TableCell>
                        <TableCell className="text-center">
                          {inv.client_name}
                        </TableCell>
                        <TableCell className="text-center">
                          {inv.piece_type}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {formatDate(inv.delivery_date)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="secondary"
                            className={
                              inv.status === "delivered"
                                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                                : inv.status === "ready_for_delivery"
                                  ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                                  : ""
                            }
                          >
                            {TAILORING_STATUS_LABELS[inv.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center tabular-nums font-semibold">
                          {formatMoney(inv.price)} ج.م
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                navigate(`/tailoring/invoices/${inv.id}`)
                              }
                              title="عرض"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                navigate(`/tailoring/invoices/${inv.id}/edit`)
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

        <TailoringInvoicePrintModal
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
