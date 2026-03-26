import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  ChevronRight,
  ArrowLeft,
  Printer,
  Pencil,
} from "lucide-react";
import { useGetTailoringInvoiceByIdQuery } from "@/api/v2/tailoring/tailoring.hooks";
import { TAILORING_STATUS_LABELS } from "@/api/v2/tailoring/tailoring.types";
import { formatDate } from "@/utils/formatDate";
import { Skeleton } from "@/components/ui/skeleton";
import { TailoringInvoicePrintModal } from "./TailoringInvoicePrintModal";

export default function TailoringInvoiceDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const invoiceId = id ? Number(id) : null;

  const { data: invoice, isPending } =
    useGetTailoringInvoiceByIdQuery(invoiceId);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  if (!invoiceId) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        معرّف الفاتورة غير صالح
      </div>
    );
  }

  if (isPending || !invoice) {
    return (
      <div dir="rtl" className="min-h-0 w-full flex-1">
        <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2 });

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <nav className="flex items-center gap-2 text-sm">
          <Link
            to="/tailoring/invoices"
            className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 transition-colors font-medium"
          >
            فواتير التفصيل
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-semibold">
            فاتورة #{invoice.invoice_number}
          </span>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/tailoring/invoices")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            رجوع للقائمة
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/tailoring/invoices/${invoiceId}/edit`)}
            className="gap-2"
          >
            <Pencil className="h-4 w-4" />
            تعديل
          </Button>
          <Button
            size="sm"
            onClick={() => setPrintModalOpen(true)}
            className="gap-2 bg-emerald-500 hover:bg-emerald-600"
          >
            <Printer className="h-4 w-4" />
            طباعة
          </Button>
        </div>

        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="border-b bg-muted/20 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
                <FileText className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  فاتورة تفصيل #{invoice.invoice_number}
                </CardTitle>
                <CardDescription>
                  تفاصيل الفاتورة والعميل
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-sm text-slate-500 mb-1">رقم الفاتورة</dt>
                <dd className="font-mono font-semibold">{invoice.invoice_number}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500 mb-1">العميل</dt>
                <dd className="font-semibold">{invoice.client_name}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500 mb-1">نوع القطعة</dt>
                <dd className="font-semibold">{invoice.piece_type}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500 mb-1">تاريخ التسليم</dt>
                <dd className="font-semibold tabular-nums">
                  {formatDate(invoice.delivery_date)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500 mb-1">الحالة</dt>
                <dd>
                  <Badge
                    variant="secondary"
                    className={
                      invoice.status === "delivered"
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                        : invoice.status === "ready_for_delivery"
                          ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                          : ""
                    }
                  >
                    {TAILORING_STATUS_LABELS[invoice.status]}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500 mb-1">السعر</dt>
                <dd className="font-bold text-emerald-600 tabular-nums">
                  {formatMoney(invoice.price)} ج.م
                </dd>
              </div>
              {invoice.deposit != null && invoice.deposit > 0 && (
                <div>
                  <dt className="text-sm text-slate-500 mb-1">العربون</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatMoney(invoice.deposit)} ج.م
                  </dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        <TailoringInvoicePrintModal
          invoiceId={null}
          invoice={invoice}
          open={printModalOpen}
          onOpenChange={setPrintModalOpen}
        />
      </div>
    </div>
  );
}
