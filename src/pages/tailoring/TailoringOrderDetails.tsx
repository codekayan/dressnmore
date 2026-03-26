import { useParams, useNavigate, Link } from "react-router";
import { toast } from "sonner";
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
  User,
  Ruler,
  ChevronRight,
  ArrowLeft,
  RefreshCw,
  Pencil,
  Scissors,
  FileText,
} from "lucide-react";
import { useGetTailoringOrderByIdQuery } from "@/api/v2/tailoring/tailoring.hooks";
import type { TTailoringOrderStatus } from "@/api/v2/tailoring/tailoring.types";
import {
  TAILORING_STATUS_LABELS,
  TAILORING_ORDER_STATUSES,
} from "@/api/v2/tailoring/tailoring.types";
import { formatDate } from "@/utils/formatDate";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMutation } from "@tanstack/react-query";
import { useUpdateTailoringOrderMutationOptions } from "@/api/v2/tailoring/tailoring.hooks";
import { useState } from "react";

export default function TailoringOrderDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const orderId = id ? Number(id) : null;

  const { data: order, isPending } = useGetTailoringOrderByIdQuery(orderId);
  const updateMutation = useMutation(useUpdateTailoringOrderMutationOptions());
  const [editStatus, setEditStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<string>("");

  const handleStatusChange = () => {
    if (!orderId || !newStatus || !order) return;
    updateMutation.mutate(
      { id: orderId, body: { status: newStatus as TTailoringOrderStatus } },
      {
        onSuccess: () => {
          toast.success("تم تحديث الحالة");
          setEditStatus(false);
          setNewStatus("");
        },
      }
    );
  };

  if (!orderId) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        معرّف الطلب غير صالح
      </div>
    );
  }

  if (isPending || !order) {
    return (
      <div dir="rtl" className="min-h-0 w-full flex-1">
        <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <nav className="flex items-center gap-2 text-sm">
          <Link
            to="/tailoring/orders"
            className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 transition-colors font-medium"
          >
            طلبات التفصيل
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="text-slate-900 dark:text-slate-100 font-semibold">
            تفاصيل الطلب #{order.id}
          </span>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/tailoring/orders")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            رجوع للقائمة
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/tailoring/orders/${orderId}/edit-measurements`)}
            className="gap-2"
          >
            <Pencil className="h-4 w-4" />
            تعديل المقاسات
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="overflow-hidden rounded-xl border shadow-sm">
            <CardHeader className="border-b bg-muted/20 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
                  <User className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <CardTitle className="text-lg">بيانات العميل</CardTitle>
                  <CardDescription>معلومات العميل المرتبط بالطلب</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">الاسم</dt>
                  <dd className="font-semibold">{order.client_name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">معرّف العميل</dt>
                  <dd className="font-mono">{order.client_id}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="overflow-hidden rounded-xl border shadow-sm">
            <CardHeader className="border-b bg-muted/20 px-6 py-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
                    <Scissors className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">حالة الطلب</CardTitle>
                    <CardDescription>تغيير حالة الطلب</CardDescription>
                  </div>
                </div>
                {!editStatus ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditStatus(true);
                      setNewStatus(order.status);
                    }}
                    className="gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    تغيير الحالة
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Select value={newStatus} onValueChange={setNewStatus}>
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TAILORING_ORDER_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {TAILORING_STATUS_LABELS[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      onClick={handleStatusChange}
                      disabled={updateMutation.isPending || newStatus === order.status}
                      className="bg-emerald-500 hover:bg-emerald-600"
                    >
                      حفظ
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditStatus(false);
                        setNewStatus("");
                      }}
                    >
                      إلغاء
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center gap-2">
                <Badge
                  variant="secondary"
                  className={
                    order.status === "delivered"
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                      : order.status === "ready_for_delivery"
                        ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                        : ""
                  }
                >
                  {TAILORING_STATUS_LABELS[order.status]}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="overflow-hidden rounded-xl border shadow-sm">
          <CardHeader className="border-b bg-muted/20 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
                <FileText className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <CardTitle className="text-lg">تفاصيل الطلب</CardTitle>
                <CardDescription>
                  نوع القطعة، المقاسات، القماش، الملاحظات وتاريخ التسليم
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500 mb-1">نوع القطعة</dt>
                <dd className="font-semibold">{order.piece_type}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500 mb-1">تاريخ التسليم</dt>
                <dd className="font-semibold tabular-nums">
                  {formatDate(order.delivery_date)}
                </dd>
              </div>
              {order.fabric && (
                <div>
                  <dt className="text-sm text-slate-500 mb-1">القماش</dt>
                  <dd className="font-semibold">{order.fabric}</dd>
                </div>
              )}
            </dl>

            {order.measurements && Object.keys(order.measurements).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Ruler className="h-5 w-5 text-emerald-600" />
                  <h3 className="font-semibold">المقاسات</h3>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4">
                  <dl className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {Object.entries(order.measurements).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <dt className="text-slate-500">{k}</dt>
                        <dd className="font-mono font-semibold">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            )}

            {order.notes && (
              <div>
                <dt className="text-sm text-slate-500 mb-1">الملاحظات</dt>
                <dd className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 text-sm">
                  {order.notes}
                </dd>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
