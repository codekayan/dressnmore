import { useState, useMemo } from "react";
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
import { List, Eye, RefreshCw } from "lucide-react";
import { useGetTailoringOrdersQuery } from "@/api/v2/tailoring/tailoring.hooks";
import {
  type TTailoringOrder,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PER_PAGE = 15;

export default function TailoringOrdersList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const page = Number(searchParams.get("page")) || 1;
  const [clientId, setClientId] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const debouncedClientId = useDebounce({ value: clientId, delay: 300 });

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

  const { data, isPending } = useGetTailoringOrdersQuery(params);
  const orders = data?.data ?? [];
  const totalPages = data?.total_pages ?? 1;
  const total = data?.total ?? 0;

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="space-y-2 border-b border-border/80 bg-muted/20 px-6 py-5">
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <List className="h-5 w-5" />
                </span>
                طلبات التفصيل
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters((p) => !p)}
              >
                {showFilters ? "إخفاء الفلاتر" : "عرض الفلاتر"}
              </Button>
            </div>
            <CardDescription>
              جميع الطلبات مع حالاتها — تغيير الحالة، عرض الطلب، تعديل المقاسات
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
                <Select value={status} onValueChange={setStatus}>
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
                    <TableHead className="text-center">العميل</TableHead>
                    <TableHead className="text-center">نوع القطعة</TableHead>
                    <TableHead className="text-center">موعد التسليم</TableHead>
                    <TableHead className="text-center">الحالة</TableHead>
                    <TableHead className="text-center">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isPending ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-10 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : orders.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-12 text-center text-muted-foreground"
                      >
                        لا توجد طلبات تفصيل
                      </TableCell>
                    </TableRow>
                  ) : (
                    orders.map((ord: TTailoringOrder) => (
                      <TableRow key={ord.id}>
                        <TableCell className="text-center">
                          {ord.client_name}
                        </TableCell>
                        <TableCell className="text-center">
                          {ord.piece_type}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {formatDate(ord.delivery_date)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="secondary"
                            className={
                              ord.status === "delivered"
                                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                                : ord.status === "ready_for_delivery"
                                  ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                                  : ""
                            }
                          >
                            {TAILORING_STATUS_LABELS[ord.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                navigate(`/tailoring/orders/${ord.id}`)
                              }
                              title="عرض الطلب"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" title="المزيد">
                                  <RefreshCw className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() =>
                                    navigate(`/tailoring/orders/${ord.id}/change-status`)
                                  }
                                >
                                  تغيير الحالة
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    navigate(`/tailoring/orders/${ord.id}/edit-measurements`)
                                  }
                                >
                                  تعديل المقاسات
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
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
                totalElementsLabel="إجمالي الطلبات"
                totalElements={total}
                totalPages={totalPages}
                isLoading={isPending}
              />
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
