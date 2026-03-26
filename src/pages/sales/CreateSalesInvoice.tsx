import { useState } from "react";
import { useNavigate } from "react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { useCreateSalesInvoiceMutationOptions } from "@/api/v2/sales/sales.hooks";
import { format } from "date-fns";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { BranchesSelect } from "@/components/custom/BranchesSelect";
import { CashboxesSelect } from "@/components/custom/CashboxesSelect";
import { useQuery } from "@tanstack/react-query";
import { useGetClothesQueryOptions } from "@/api/v2/clothes/clothes.hooks";
import type { TClothResponse } from "@/api/v2/clothes/clothes.types";

const formSchema = z.object({
  client_id: z.string().min(1, "العميل مطلوب"),
  branch_id: z.string().optional(),
  discount: z.number().min(0).optional(),
  payment_amount: z.number().min(0).optional(),
  payment_method: z.enum(["cash", "bank_transfer", "check"]).optional(),
  cashbox_id: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type InvoiceItem = {
  product_id: number;
  product_code: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  discount: number;
  available_quantity?: number;
};

const PAYMENT_METHODS = [
  { value: "cash", label: "نقدي" },
  { value: "bank_transfer", label: "تحويل بنكي" },
  { value: "check", label: "شيك" },
] as const;

export default function CreateSalesInvoice() {
  const navigate = useNavigate();
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [addQty, setAddQty] = useState(1);
  const [addPrice, setAddPrice] = useState(0);

  const { data: clothesData } = useQuery({
    ...useGetClothesQueryOptions({
      page: 1,
      per_page: 100,
      status: "ready_for_rent",
    }),
  });
  const clothes = clothesData?.data ?? [];

  const mutation = useMutation(useCreateSalesInvoiceMutationOptions());

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      client_id: "",
      branch_id: "",
      discount: 0,
      payment_amount: 0,
      payment_method: "cash",
      cashbox_id: "",
      notes: "",
    },
  });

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
    (sum, i) => sum + (i.quantity * i.unit_price - (i.discount || 0)),
    0
  );
  const invoiceDiscount = form.watch("discount") ?? 0;
  const total = Math.max(0, subtotal - invoiceDiscount);

  const onSubmit = form.handleSubmit((values) => {
    if (items.length === 0) {
      toast.error("أضف منتجاً واحداً على الأقل");
      return;
    }
    if (!values.branch_id) {
      toast.error("يجب اختيار الفرع لإنشاء طلب بيع");
      return;
    }
    mutation.mutate(
      {
        client_id: Number(values.client_id),
        branch_id: Number(values.branch_id),
        delivery_date: format(new Date(), "yyyy-MM-dd"),
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount: i.discount || 0,
        })),
        discount: values.discount || 0,
        payment_amount: values.payment_amount || 0,
        payment_method: values.payment_method || "cash",
        cashbox_id: values.cashbox_id ? Number(values.cashbox_id) : undefined,
        notes: values.notes,
      },
      {
        onSuccess: (invoice) => {
          if (invoice) {
            toast.success("تم إنشاء الفاتورة بنجاح");
            navigate(`/sales/invoices/${invoice.id}`);
          }
        },
      }
    );
  });

  return (
    <div dir="rtl" className="min-h-0 w-full flex-1">
      <div className="w-full space-y-6 px-4 py-6 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle>إنشاء فاتورة بيع</CardTitle>
            <CardDescription>
              اختر العميل والمنتجات، حدد الكميات والأسعار، وأضف الخصم والدفع
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>العميل *</Label>
                  <ClientsSelect
                    value={form.watch("client_id")}
                    onChange={form.setValue.bind(null, "client_id")}
                    placeholder="اختر العميل"
                  />
                  {form.formState.errors.client_id && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.client_id.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>الفرع</Label>
                  <BranchesSelect
                    value={form.watch("branch_id") ?? ""}
                    onChange={(v) => form.setValue("branch_id", v)}
                  />
                </div>
              </div>

              <div className="rounded-lg border p-4 space-y-4">
                <h3 className="font-semibold">إضافة منتجات</h3>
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
                  <div className="mt-4 border-t pt-4">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-right py-2">المنتج</th>
                          <th className="text-right py-2">الكمية</th>
                          <th className="text-right py-2">السعر</th>
                          <th className="text-right py-2">الخصم</th>
                          <th className="text-right py-2">الإجمالي</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr key={item.product_id} className="border-b">
                            <td className="py-2 font-mono">{item.product_code}</td>
                            <td className="py-2">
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
                            <td className="py-2">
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
                            <td className="py-2">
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
                            <td className="py-2 tabular-nums">
                              {(
                                item.quantity * item.unit_price -
                                (item.discount || 0)
                              ).toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                              })}{" "}
                              ج.م
                            </td>
                            <td className="py-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.product_id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>خصم على الفاتورة (ج.م)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    {...form.register("discount", {
                      valueAsNumber: true,
                    })}
                  />
                </div>
              </div>

              <div className="rounded-lg bg-muted/50 p-4 space-y-4">
                <h3 className="font-semibold">تسجيل الدفع</h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>مبلغ الدفع (ج.م)</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      {...form.register("payment_amount", {
                        valueAsNumber: true,
                      })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>طريقة الدفع</Label>
                    <Select
                      value={form.watch("payment_method")}
                      onValueChange={(v) =>
                        form.setValue("payment_method", v as "cash" | "bank_transfer" | "check")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_METHODS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>الصندوق</Label>
                    <CashboxesSelect
                      value={form.watch("cashbox_id")}
                      onChange={form.setValue.bind(null, "cashbox_id")}
                      placeholder="اختر الصندوق"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <Textarea {...form.register("notes")} rows={2} />
              </div>

              <div className="flex items-center justify-between border-t pt-6">
                <div className="text-lg font-bold">
                  الإجمالي: {total.toLocaleString("en-US", { minimumFractionDigits: 2 })} ج.م
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate("/sales/invoices")}
                  >
                    إلغاء
                  </Button>
                  <Button type="submit" disabled={mutation.isPending}>
                    {mutation.isPending ? "جاري الحفظ..." : "حفظ الفاتورة"}
                    <ArrowRight className="mr-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
