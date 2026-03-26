import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  ChevronRight,
  User,
  ShoppingBag,
  ArrowRight,
  Plus,
  X,
} from "lucide-react";
import { SalesStepsStepper } from "@/components/custom/SalesStepsStepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { useGetClothesQueryOptions } from "@/api/v2/clothes/clothes.hooks";
import { formatPhone } from "@/utils/formatPhone";
import type { TClothResponse } from "@/api/v2/clothes/clothes.types";
import type { TClientResponse } from "@/api/v2/clients/clients.types";

type InvoiceItem = {
  product_id: number;
  product_code: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  discount: number;
  available_quantity?: number;
};

type LocationState = {
  client_id: number;
  branch_id?: number;
  client?: TClientResponse;
};

export default function SalesChooseProducts() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  const [selectedProductId, setSelectedProductId] = useState("");
  const [addQty, setAddQty] = useState(1);
  const [addPrice, setAddPrice] = useState(0);
  const [items, setItems] = useState<InvoiceItem[]>([]);

  const { data: clothesData } = useQuery({
    ...useGetClothesQueryOptions({
      page: 1,
      per_page: 100,
      status: "ready_for_rent",
    }),
  });
  const clothes = clothesData?.data ?? [];

  useEffect(() => {
    if (!state?.client_id) {
      navigate("/sales/invoices/create/choose-client");
      toast.error("يجب اختيار عميل أولاً");
    }
  }, [state, navigate]);

  const client = state?.client;
  const clientName =
    client?.name ||
    [client?.first_name, client?.middle_name, client?.last_name]
      .filter(Boolean)
      .join(" ");

  const addItem = () => {
    if (!selectedProductId) {
      toast.error("اختر منتجاً");
      return;
    }
    const cloth = clothes.find((c: TClothResponse) => c.id === Number(selectedProductId));
    if (!cloth) return;
    const available = (cloth as { available_quantity?: number }).available_quantity ?? 999;
    if (addQty <= 0) {
      toast.error("الكمية يجب أن تكون أكبر من صفر");
      return;
    }
    if (addQty > available) {
      toast.error(
        `المخزون يحتوي على ${available} قطعة. يرجى اختيار الكمية المناسبة.`
      );
      return;
    }
    const existing = items.find((i) => i.product_id === cloth.id);
    if (existing) {
      const newTotal = existing.quantity + addQty;
      if (newTotal > available) {
        toast.error(
          `المخزون يحتوي على ${available} قطعة. الكمية الحالية + الجديدة = ${newTotal}`
        );
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          i.product_id === cloth.id
            ? { ...i, quantity: i.quantity + addQty }
            : i
        )
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          product_id: cloth.id,
          product_code: cloth.code,
          product_name: cloth.description ?? cloth.code,
          quantity: addQty,
          unit_price: addPrice || 0,
          discount: 0,
          available_quantity: available,
        },
      ]);
    }
    setSelectedProductId("");
    setAddQty(1);
    setAddPrice(0);
    toast.success("تم إضافة المنتج");
  };

  const removeItem = (productId: number) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const updateItem = (productId: number, field: keyof InvoiceItem, value: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.product_id === productId ? { ...i, [field]: value } : i
      )
    );
  };

  const subtotal = items.reduce(
    (sum, i) => sum + i.quantity * i.unit_price - (i.discount || 0),
    0
  );

  const handleContinue = () => {
    if (items.length === 0) {
      toast.error("يجب إضافة منتج واحد على الأقل");
      return;
    }
    navigate("/sales/invoices/create/review", {
      state: {
        client_id: state!.client_id,
        branch_id: state!.branch_id,
        client: state!.client,
        items,
      },
    });
  };

  if (!state?.client_id) return null;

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
            currentStep={2}
            stepState={{
              1: { client_id: state.client_id, branch_id: state.branch_id, client: state.client },
              3:
                items.length >= 1
                  ? {
                      client_id: state.client_id,
                      branch_id: state.branch_id,
                      client: state.client,
                      items,
                    }
                  : undefined,
            }}
            allowNextStep={items.length >= 1}
            allowCurrentStepClick={items.length >= 1}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            اختيار المنتجات
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            أضف المنتجات مع الكميات والأسعار للمتابعة إلى المراجعة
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
                    <ShoppingBag className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                      المنتجات المختارة
                    </h2>
                    <p className="mt-1 text-sm text-white/90">
                      {items.length} قطعة · الخطوة التالية: المراجعة
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>المنتج</span>
                  <span>إجراء</span>
                </div>
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {items.length === 0 ? (
                    <div className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      لم تختر أي منتجات بعد
                    </div>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.product_id}
                        className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {item.product_code}
                          </span>
                          <span className="mr-2 text-slate-500 dark:text-slate-400 text-xs">
                            × {item.quantity}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          onClick={() => removeItem(item.product_id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {items.length > 0 && (
                <div className="border-t border-slate-200 dark:border-slate-700 px-6 py-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      الإجمالي الفرعي
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م
                    </span>
                  </div>
                </div>
              )}

              <div className="p-6">
                <Button
                  onClick={handleContinue}
                  disabled={items.length === 0}
                  className="w-full h-12 rounded-xl bg-[#5170ff] hover:bg-[#4560e6] text-white font-semibold shadow-lg shadow-[#5170ff]/30 transition-all hover:shadow-xl hover:shadow-[#5170ff]/40 active:scale-[0.98] disabled:opacity-50"
                >
                  المتابعة إلى المراجعة
                  <ArrowRight className="mr-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1 space-y-6">
            {client && (
              <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                      <User className="h-5 w-5 text-[#5170ff]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        معلومات العميل
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        العميل المختار لهذه الفاتورة
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/40 dark:ring-slate-700/40">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        الاسم الكامل
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {clientName || "—"}
                      </p>
                    </div>
                    {client.phones?.length ? (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/40 dark:ring-slate-700/40 sm:col-span-2 md:col-span-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          أرقام الهاتف
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                          {client.phones
                            ?.map((p) => formatPhone(p.phone, ""))
                            .filter(Boolean)
                            .join("، ") || "—"}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5170ff]/10">
                    <ShoppingBag className="h-5 w-5 text-[#5170ff]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      إضافة منتجات
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      اختر المنتج والكمية والسعر ثم أضفه للفاتورة
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-6">
                <div className="flex flex-wrap gap-2 items-end">
                  <div className="flex-1 min-w-[180px] space-y-1">
                    <Label>المنتج</Label>
                    <Select
                      value={selectedProductId}
                      onValueChange={setSelectedProductId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="اختر منتجاً" />
                      </SelectTrigger>
                      <SelectContent>
                        {clothes.map((c: TClothResponse) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.code} — {c.description ?? "—"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24 space-y-1">
                    <Label>الكمية</Label>
                    <Input
                      type="number"
                      min={1}
                      value={addQty}
                      onChange={(e) =>
                        setAddQty(Math.max(1, Number(e.target.value) || 1))
                      }
                    />
                  </div>
                  <div className="w-28 space-y-1">
                    <Label>السعر</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={addPrice || ""}
                      onChange={(e) =>
                        setAddPrice(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                  <Button type="button" onClick={addItem} className="gap-2">
                    <Plus className="h-4 w-4" />
                    إضافة
                  </Button>
                </div>

                {items.length > 0 && (
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-4">جدول المنتجات المضافة</h3>
                    <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-slate-50 dark:bg-slate-800/50">
                            <th className="text-right py-3 px-4">المنتج</th>
                            <th className="text-right py-3 px-4">الكمية</th>
                            <th className="text-right py-3 px-4">السعر</th>
                            <th className="text-right py-3 px-4">الخصم</th>
                            <th className="text-right py-3 px-4">الإجمالي</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item) => (
                            <tr key={item.product_id} className="border-b">
                              <td className="py-3 px-4 font-mono">{item.product_code}</td>
                              <td className="py-3 px-4">
                                <Input
                                  type="number"
                                  min={1}
                                  className="w-20"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const q = Number(e.target.value) || 1;
                                    const avail = item.available_quantity ?? 999;
                                    if (q > avail) {
                                      toast.error(
                                        `المخزون يحتوي على ${avail} قطعة`
                                      );
                                      return;
                                    }
                                    updateItem(item.product_id, "quantity", q);
                                  }}
                                />
                              </td>
                              <td className="py-3 px-4">
                                <Input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  className="w-24"
                                  value={item.unit_price}
                                  onChange={(e) =>
                                    updateItem(
                                      item.product_id,
                                      "unit_price",
                                      Number(e.target.value) || 0
                                    )
                                  }
                                />
                              </td>
                              <td className="py-3 px-4">
                                <Input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  className="w-20"
                                  value={item.discount}
                                  onChange={(e) =>
                                    updateItem(
                                      item.product_id,
                                      "discount",
                                      Number(e.target.value) || 0
                                    )
                                  }
                                />
                              </td>
                              <td className="py-3 px-4 tabular-nums">
                                {(
                                  item.quantity * item.unit_price -
                                  (item.discount || 0)
                                ).toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                })}{" "}
                                ج.م
                              </td>
                              <td className="py-3 px-4">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeItem(item.product_id)}
                                >
                                  <X className="h-4 w-4 text-destructive" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
