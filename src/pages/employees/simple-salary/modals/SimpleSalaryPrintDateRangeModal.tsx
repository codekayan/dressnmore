import { useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Printer } from "lucide-react";
import type { TSimpleSalarySummary } from "@/api/simple-salary/simple-salary.types";
import { getSimpleSalarySummary } from "@/api/simple-salary/simple-salary.service";
import { getDefaultPeriod } from "../constants";
import { toast } from "sonner";

export type SimpleSalaryPrintDateRangeModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: number;
  employeeName: string;
  onPrintReady: (summary: TSimpleSalarySummary) => void;
};

export function SimpleSalaryPrintDateRangeModal({
  open,
  onOpenChange,
  employeeId,
  employeeName,
  onPrintReady,
}: SimpleSalaryPrintDateRangeModalProps) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (fromDate && toDate && fromDate > toDate) {
      toast.error("من التاريخ يجب أن يكون قبل أو يساوي إلى التاريخ");
      return;
    }
    setLoading(true);
    const params: { from_date?: string; to_date?: string } = {};
    if (fromDate) params.from_date = fromDate;
    if (toDate) params.to_date = toDate;
    const summary = await getSimpleSalarySummary(employeeId, getDefaultPeriod(), params);
    setLoading(false);
    if (summary) {
      onOpenChange(false);
      onPrintReady(summary);
    } else {
      toast.error("لا توجد بيانات للطباعة");
    }
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFromDate("");
      setToDate("");
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-5 w-5" />
            طباعة فاتورة كشف الراتب
          </DialogTitle>
          <DialogDescription>
            {employeeName} — اختر نطاق التاريخ للطباعة (اختياري)
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="from_date">من تاريخ (اختياري)</Label>
            <Input
              id="from_date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="to_date">إلى تاريخ (اختياري)</Label>
            <Input
              id="to_date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="gap-2">
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Printer className="h-4 w-4" />
            )}
            عرض وطباعة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
