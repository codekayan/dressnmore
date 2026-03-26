import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Plus, Trash2, Shirt, FileText, ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SalesStepsStepper } from "@/components/custom/SalesStepsStepper";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { useGetClothesQueryOptions } from "@/api/v2/clothes/clothes.hooks";
import type { TClothResponse } from "@/api/v2/clothes/clothes.types";
import type { SalesChooseClientState } from "./SalesChooseClient";

export type SalesChooseProductsState = SalesChooseClientState & {
  items: {
    product_id: number;
    product_code: string;
    product_name?: string;
    quantity: number;
    unit_price: number;
    discount: number;
    available_quantity?: number;
  }[];
};

type SelectedItem = {
  product_id: number;
  product_code: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  discount: number;
  available_quantity?: number;
};

export default function SalesChooseProducts() {
  const location = useLocation();
  const navigate = useNavigate();
  const clientState = location.state as SalesChooseClientState | null;

  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [addQty, setAddQty] = useState(1);
  const [addPrice, setAddPrice] = useState(0);
  const [addDiscount, setAddDiscount] = useState(0);
  const [items, setItems] = useState<SelectedItem[]>([]);

  const branchIdForClothes = clientState?.branch_id;
  const { data: clothesData } = useQuery({
    ...useGetClothesQueryOptions({
      page: 1,
      per_page: 200,
      status: "ready_for_rent",
      ...(branchIdForClothes ? { branch_id: branchIdForClothes } : {}),
    }),
  });
  const clothes = clothesData?.data ?? [];

  useEffect(() => {
    if (!clientState?.client_id) {
      toast.error("يجب اختيار العميل أولاً");
      navigate("/sales/choose-client");
      return;
    }
    if (!clientState.branch_id) {
      toast.error("يجب اختيار الفرع من صفحة العميل أولاً");
      navigate("/sales/choose-client");
    }
  }, [clientState, navigate]);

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
      toast.error(`المخزون يحتوي على ${available} قطعة`);
      return;
    }
    const existing = items.find((i) => i.product_id === cloth.id);
    if (existing) {
      const newTotal = existing.quantity + addQty;
      if (newTotal > available) {
        toast.error(`المخزون يحتوي على ${available} قطعة`);
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          i.product_id === cloth.id ? { ...i, quantity: i.quantity + addQty } : i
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
          discount: addDiscount || 0,
          available_quantity: available,
        },
      ]);
    }
    setSelectedProductId("");
    setAddQty(1);
    setAddPrice(0);
    setAddDiscount(0);
  };

  const removeItem = (productId: number) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const updateItem = (productId: number, field: keyof SelectedItem, value: number) => {
    setItems((prev) =>
      prev.map((i) => (i.product_id === productId ? { ...i, [field]: value } : i))
    );
  };

  const subtotal = items.reduce(
    (sum, i) => sum + i.quantity * i.unit_price - (i.discount || 0),
    0
  );

  const handleNext = () => {
    if (items.length === 0) {
      toast.error("أضف منتجاً واحداً على الأقل");
      return;
    }
    const ids = items.map((i) => i.product_id);
    if (new Set(ids).size !== ids.length) {
      toast.error("لا يمكن تكرار نفس القطعة في طلب البيع الواحد");
      return;
    }
    const state: SalesChooseProductsState = {
      ...clientState!,
      items,
    };
    navigate("/sales/create-invoice", { state });
  };

  if (!clientState?.client_id || !clientState.branch_id) return null;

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
            قائمة فواتير البيع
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
              1: clientState,
              2: { ...clientState, items },
            }}
            allowCurrentStepClick
          />
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">
          {/* Aside panel */}
          <aside className="w-full order-first lg:order-none lg:col-start-2 lg:row-start-1">
            <div className="sticky top-24 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#5170ff] to-[#3d5ae0] px-8 py-8">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-50" />
                <div className="relative flex items-center gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md ring-1 ring-white/30">
                    <FileText className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                      ملخص الفاتورة
                    </h2>
                    <p className="mt-1 text-sm text-white/90">
                      {items.length} منتج · اختيار المنتجات
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>المنتج</span>
                  <span>المبلغ</span>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => {
                    const lineTotal =
                      item.quantity * item.unit_price - (item.discount || 0);
                    return (
                      <div
                        key={item.product_id}
                        className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.product_name ?? item.product_code}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono">{item.product_code}</span>
                            {" · "}
                            {item.quantity} × {item.unit_price.toFixed(0)} ج.م
                          </p>
                        </div>
                        <span className="font-bold text-slate-900 dark:text-slate-100 shrink-0 tabular-nums">
                          {lineTotal.toFixed(0)} ج.م
                        </span>
                      </div>
                    );
                  })}
                  {items.length === 0 && (
                    <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      لم تضف أي منتجات بعد
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 px-6 py-6">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    الإجمالي الفرعي
                  </span>
                  <span className="text-xl font-bold text-[#5170ff] tabular-nums">
                    {subtotal.toFixed(0)} ج.م
                  </span>
                </div>
              </div>

              <div className="space-y-3 p-6">
                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={items.length === 0}
                  className="w-full h-12 rounded-xl bg-[#5170ff] hover:bg-[#4560e6] text-white font-semibold shadow-lg shadow-[#5170ff]/30"
                >
                  التالي: المراجعة والحفظ
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full h-10 rounded-xl"
                  onClick={() => navigate("/sales/choose-client", { state: clientState })}
                >
                  <ArrowLeft className="ml-2 h-4 w-4" />
                  رجوع
                </Button>
              </div>
            </div>
          </aside>

          {/* Main form */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/30 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
              <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-8 py-6">
                <div className="flex items-center gap-5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#5170ff]/10 ring-1 ring-[#5170ff]/20">
                    <Shirt className="h-7 w-7 text-[#5170ff]" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      اختيار المنتجات
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      أضف المنتجات مع الكمية والسعر والخصم
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <section className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                  <h3 className="font-semibold mb-4">إضافة منتج</h3>
                  <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[200px] space-y-2">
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
                    <div className="w-24 space-y-2">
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
                    <div className="w-28 space-y-2">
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
                    <div className="w-24 space-y-2">
                      <Label>الخصم</Label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={addDiscount || ""}
                        onChange={(e) =>
                          setAddDiscount(Number(e.target.value) || 0)
                        }
                      />
                    </div>
                    <Button type="button" onClick={addItem} className="gap-2">
                      <Plus className="h-4 w-4" />
                      إضافة
                    </Button>
                  </div>
                </section>

                {items.length > 0 && (
                  <section className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 ring-1 ring-slate-200/60 dark:ring-slate-700/50">
                    <h3 className="font-semibold mb-4">المنتجات المختارة</h3>
                    <div className="space-y-3">
                      {items.map((item) => (
                        <div
                          key={item.product_id}
                          className="flex flex-wrap items-center gap-3 rounded-xl bg-white dark:bg-slate-900 p-4 ring-1 ring-slate-200/60 dark:ring-slate-700/50"
                        >
                          <span className="font-mono font-semibold">
                            {item.product_code}
                          </span>
                          <Input
                            type="number"
                            min={1}
                            className="w-20"
                            value={item.quantity}
                            onChange={(e) => {
                              const q = Number(e.target.value) || 1;
                              const avail = item.available_quantity ?? 999;
                              if (q > avail) {
                                toast.error(`المخزون: ${avail} قطعة`);
                                return;
                              }
                              updateItem(item.product_id, "quantity", q);
                            }}
                          />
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
                          <span className="tabular-nums text-sm">
                            {(
                              item.quantity * item.unit_price -
                              (item.discount || 0)
                            ).toFixed(0)}{" "}
                            ج.م
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeItem(item.product_id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
