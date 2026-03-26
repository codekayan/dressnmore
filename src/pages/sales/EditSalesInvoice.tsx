import { useParams, useNavigate } from "react-router";
import { useEffect } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClientsSelect } from "@/components/custom/ClientsSelect";
import { BranchesSelect } from "@/components/custom/BranchesSelect";
import { EmployeesSelect } from "@/components/custom/EmployeesSelect";
import { ProductsSelect } from "@/components/custom/ProductsSelect";
import {
  useGetSalesInvoiceByIdQueryOptions,
  useUpdateSalesInvoiceMutationOptions,
} from "@/api/v2/sales/sales.hooks";
import { Plus, Trash2 } from "lucide-react";

const itemSchema = z.object({
  product_id: z.number({ required_error: "يجب اختيار المنتج" }),
  quantity: z.number().min(1, "الكمية يجب أن تكون 1 على الأقل"),
  unit_price: z.number().min(0, "السعر يجب أن يكون 0 أو أكثر"),
  discount: z.number().min(0).optional(),
});

const formSchema = z.object({
  client_id: z.string().min(1, "يجب اختيار العميل"),
  branch_id: z.string().optional(),
  employee_id: z.string().optional(),
  items: z.array(itemSchema).min(1, "يجب إضافة منتج واحد على الأقل"),
  discount: z.number().min(0).optional(),
  paid: z.number().min(0).optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

function EditSalesInvoice() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const invoiceId = id ? parseInt(id, 10) : 0;

  const { data: invoice, isPending } = useQuery(
    useGetSalesInvoiceByIdQueryOptions(invoiceId)
  );

  const updateMutation = useMutation(useUpdateSalesInvoiceMutationOptions());

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      client_id: "",
      branch_id: "",
      employee_id: "",
      items: [{ product_id: 0, quantity: 1, unit_price: 0, discount: 0 }],
      discount: 0,
      paid: 0,
      notes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const items = useWatch({ control: form.control, name: "items" });
  const branchId = useWatch({ control: form.control, name: "branch_id" });

  const { totalAfterDiscount } = (() => {
    const list = items ?? [];
    let st = 0;
    for (const item of list) {
      const price = Number(item?.unit_price) || 0;
      const qty = Number(item?.quantity) || 0;
      const disc = Number(item?.discount) || 0;
      st += price * qty - disc;
    }
    const orderDisc = Number(form.watch("discount")) || 0;
    return { totalAfterDiscount: Math.max(0, st - orderDisc) };
  })();

  useEffect(() => {
    if (invoice) {
      form.reset({
        client_id: String(invoice.client_id),
        branch_id: invoice.branch_id ? String(invoice.branch_id) : "",
        employee_id: invoice.employee_id ? String(invoice.employee_id) : "",
        items:
          invoice.items?.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            unit_price: i.unit_price,
            discount: i.discount ?? 0,
          })) ?? [{ product_id: 0, quantity: 1, unit_price: 0, discount: 0 }],
        discount: invoice.discount ?? 0,
        paid: invoice.total_paid ?? 0,
        notes: "",
      });
    }
  }, [invoice?.id]);

  const onSubmit = (values: FormValues) => {
    const payload = {
      client_id: Number(values.client_id),
      branch_id: values.branch_id ? Number(values.branch_id) : undefined,
      employee_id: values.employee_id ? Number(values.employee_id) : undefined,
      items: values.items.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        unit_price: i.unit_price,
        discount: i.discount ?? 0,
      })),
      discount: values.discount ?? 0,
      paid: values.paid ?? 0,
      notes: values.notes ?? undefined,
    };

    updateMutation.mutate(
      { id: invoiceId, body: payload },
      {
        onSuccess: () => {
          toast.success("تم تحديث الفاتورة بنجاح");
          navigate(`/sales/invoices/${invoiceId}`);
        },
        onError: (err: { message?: string }) => {
          toast.error("خطأ في تحديث الفاتورة", {
            description: err?.message ?? "حدث خطأ غير متوقع",
          });
        },
      }
    );
  };

  if (isPending || !invoice) {
    return (
      <div dir="rtl" className="w-full py-6">
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            {isPending ? "جاري التحميل..." : "الفاتورة غير موجودة"}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div dir="rtl" className="w-full py-6">
      <Card>
        <CardHeader>
          <CardTitle>تعديل فاتورة بيع #{invoice.id}</CardTitle>
          <CardContent className="pt-0 text-muted-foreground">
            تعديل بيانات فاتورة البيع
          </CardContent>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField
                  control={form.control}
                  name="client_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>العميل *</FormLabel>
                      <FormControl>
                        <ClientsSelect
                          value={field.value}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="branch_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الفرع</FormLabel>
                      <FormControl>
                        <BranchesSelect
                          value={field.value ?? ""}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="employee_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الموظف</FormLabel>
                      <FormControl>
                        <EmployeesSelect
                          params={{ per_page: 20 }}
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          placeholder="اختر الموظف..."
                          allowClear
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <FormLabel>المنتجات</FormLabel>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      append({
                        product_id: 0,
                        quantity: 1,
                        unit_price: 0,
                        discount: 0,
                      })
                    }
                  >
                    <Plus className="ml-1 h-4 w-4" />
                    إضافة منتج
                  </Button>
                </div>

                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex flex-wrap items-end gap-4 rounded-lg border p-4"
                  >
                    <FormField
                      control={form.control}
                      name={`items.${index}.product_id`}
                      render={({ field: f }) => (
                        <FormItem className="flex-1 min-w-[180px]">
                          <FormLabel>المنتج</FormLabel>
                          <FormControl>
                            <ProductsSelect
                              value={f.value && f.value > 0 ? String(f.value) : ""}
                              onChange={(v) => f.onChange(v ? Number(v) : 0)}
                              branchId={
                                branchId ? Number(branchId) : undefined
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`items.${index}.quantity`}
                      render={({ field: f }) => (
                        <FormItem className="w-24">
                          <FormLabel>الكمية</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              value={f.value ?? ""}
                              onChange={(e) =>
                                f.onChange(
                                  e.target.value
                                    ? parseInt(e.target.value, 10)
                                    : 0
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`items.${index}.unit_price`}
                      render={({ field: f }) => (
                        <FormItem className="w-28">
                          <FormLabel>السعر</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              step={0.01}
                              value={f.value ?? ""}
                              onChange={(e) =>
                                f.onChange(
                                  e.target.value
                                    ? parseFloat(e.target.value)
                                    : 0
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`items.${index}.discount`}
                      render={({ field: f }) => (
                        <FormItem className="w-24">
                          <FormLabel>خصم</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              value={f.value ?? ""}
                              onChange={(e) =>
                                f.onChange(
                                  e.target.value
                                    ? parseFloat(e.target.value)
                                    : 0
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField
                  control={form.control}
                  name="discount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>خصم على الفاتورة</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="paid"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المدفوع</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="ملاحظات اختيارية" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm font-medium">
                  الإجمالي: {totalAfterDiscount.toLocaleString()} ج.م
                </p>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "جاري الحفظ..." : "حفظ التعديلات"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(`/sales/invoices/${invoiceId}`)}
                >
                  إلغاء
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

export default EditSalesInvoice;
