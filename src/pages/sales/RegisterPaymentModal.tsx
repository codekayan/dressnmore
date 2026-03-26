import { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import type { TSalesInvoice } from "@/api/v2/sales/sales.types";
import { useAddPaymentToSalesInvoiceMutationOptions } from "@/api/v2/sales/sales.hooks";

const formSchema = z.object({
  amount: z
    .number({ required_error: "المبلغ مطلوب" })
    .min(0.01, "المبلغ يجب أن يكون أكبر من صفر"),
  payment_method: z.enum(["cash", "bank_transfer", "check"]),
});

type FormValues = z.infer<typeof formSchema>;

const PAYMENT_METHODS = [
  { value: "cash" as const, label: "نقدي" },
  { value: "bank_transfer" as const, label: "تحويل بنكي" },
  { value: "check" as const, label: "شيك" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: TSalesInvoice;
  onSuccess?: () => void;
};

export function RegisterPaymentModal({
  open,
  onOpenChange,
  invoice,
  onSuccess,
}: Props) {
  const remaining = Number(invoice.total_remaining) || 0;
  const paymentMutation = useMutation(useAddPaymentToSalesInvoiceMutationOptions());

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: remaining > 0 ? remaining : 0,
      payment_method: "cash",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        amount: remaining > 0 ? remaining : 0,
        payment_method: "cash",
      });
    }
  }, [open, remaining, form]);

  const onSubmit = (values: FormValues) => {
    if (values.amount > remaining + 0.0001) {
      toast.error("المبلغ أكبر من المتبقي على الفاتورة");
      return;
    }
    paymentMutation.mutate(
      {
        invoiceId: invoice.id,
        amount: values.amount,
        paymentMethod: values.payment_method,
      },
      {
        onSuccess: (updated) => {
          if (updated) {
            toast.success("تم تسجيل الدفعة بنجاح");
            onOpenChange(false);
            onSuccess?.();
          }
        },
        onError: (err: unknown) => {
          const msg =
            err instanceof Error ? err.message : "تعذر تسجيل الدفعة";
          toast.error(msg);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تسجيل دفعة — فاتورة #{invoice.invoice_number}</DialogTitle>
          <DialogDescription>
            المتبقي: {remaining.toLocaleString("en-US", { minimumFractionDigits: 2 })}{" "}
            ج.م
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>المبلغ (ج.م)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step={0.01}
                      placeholder="0.00"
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
              name="payment_method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>طريقة الدفع</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                إلغاء
              </Button>
              <Button type="submit" disabled={paymentMutation.isPending}>
                {paymentMutation.isPending ? "جاري التسجيل..." : "تسجيل الدفعة"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
