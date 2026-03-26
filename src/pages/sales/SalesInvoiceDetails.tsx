import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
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
import { ArrowRight, Pencil, Printer, CreditCard } from "lucide-react";
import { useGetSalesInvoiceByIdQuery } from "@/api/v2/sales/sales.hooks";
import { formatDate } from "@/utils/formatDate";
import { Skeleton } from "@/components/ui/skeleton";
import { SalesInvoicePrintModal } from "./SalesInvoicePrintModal";
import { RegisterPaymentModal } from "./RegisterPaymentModal";
import { useQueryClient } from "@tanstack/react-query";
import { SALES_KEY } from "@/api/v2/sales/sales.hooks";

export default function SalesInvoiceDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const invoiceId = id ? Number(id) : null;

  const { data: invoice, isPending } = useGetSalesInvoiceByIdQuery(invoiceId);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const isPaymentPath = /\/sales\/invoices\/\d+\/payment$/.test(
    location.pathname
  );

  useEffect(() => {
    if (invoice && isPaymentPath && invoice.total_remaining > 0) {
      setPaymentModalOpen(true);
    }
  }, [invoice?.id, isPaymentPath, invoice?.total_remaining]);

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2 });

  if (!invoiceId) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        معرّف الفاتورة غير صالح
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        الفاتورة غير موجودة
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/sales/invoices")}
            className="gap-1"
          >
            <ArrowRight className="h-4 w-4" />
            رجوع
          </Button>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>فاتورة #{invoice.invoice_number}</CardTitle>
              <CardDescription>
                {invoice.client_name} — {formatDate(invoice.created_at)}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/sales/invoices/${invoice.id}/edit`)}
                className="gap-1"
              >
                <Pencil className="h-4 w-4" />
                تعديل
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPrintModalOpen(true)}
                className="gap-1"
              >
                <Printer className="h-4 w-4" />
                طباعة
              </Button>
              {invoice.total_remaining > 0 && (
                <Button
                  size="sm"
                  onClick={() => setPaymentModalOpen(true)}
                  className="gap-1"
                >
                  <CreditCard className="h-4 w-4" />
                  تسجيل دفعة
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">الإجمالي</p>
                <p className="text-lg font-semibold tabular-nums">
                  {formatMoney(invoice.total_amount)} ج.م
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">المدفوع</p>
                <p className="text-lg font-semibold tabular-nums text-emerald-600">
                  {formatMoney(invoice.total_paid)} ج.م
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">المتبقي</p>
                <p className="text-lg font-semibold tabular-nums text-amber-600">
                  {formatMoney(invoice.total_remaining)} ج.م
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">تفاصيل المنتجات</h3>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المنتج</TableHead>
                      <TableHead className="text-right">الكمية</TableHead>
                      <TableHead className="text-right">السعر</TableHead>
                      <TableHead className="text-right">الخصم</TableHead>
                      <TableHead className="text-right">الإجمالي</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(invoice.items ?? []).map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-mono">
                          {item.product_code}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(item.unit_price)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(item.discount ?? 0)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(item.total)} ج.م
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>

        <SalesInvoicePrintModal
          invoiceId={invoice.id}
          invoice={invoice}
          open={printModalOpen}
          onOpenChange={setPrintModalOpen}
        />

        <RegisterPaymentModal
          open={paymentModalOpen}
          onOpenChange={(open) => {
            setPaymentModalOpen(open);
            if (!open && isPaymentPath) {
              navigate(`/sales/invoices/${invoice.id}`, { replace: true });
            }
          }}
          invoice={invoice}
          onSuccess={() => {
            queryClient.invalidateQueries({
              queryKey: [SALES_KEY, "invoice", invoice.id],
            });
            queryClient.invalidateQueries({ queryKey: [SALES_KEY, "invoices"] });
          }}
        />
      </div>
    </div>
  );
}
