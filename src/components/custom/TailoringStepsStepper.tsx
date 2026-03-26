import { Link } from "react-router";
import { ChevronLeft, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, label: "اختيار العميل", path: "/tailoring/choose-client" },
  { id: 2, label: "تفاصيل القطعة", path: "/tailoring/choose-client" },
  { id: 3, label: "المراجعة والحفظ", path: "/tailoring/choose-client" },
] as const;

type Props = {
  currentStep: 1 | 2 | 3;
  stepState?: Partial<Record<1 | 2 | 3, Record<string, unknown>>>;
  allowNextStep?: boolean;
  allowCurrentStepClick?: boolean;
};

export function TailoringStepsStepper({
  currentStep,
  stepState,
  allowNextStep,
  allowCurrentStepClick,
}: Props) {
  return (
    <nav
      aria-label="خطوات إنشاء فاتورة التفصيل"
      className="w-full"
      dir="rtl"
    >
      <ol className="flex items-center justify-center gap-0 sm:gap-1 flex-nowrap overflow-x-auto pb-1">
        {STEPS.map((step, index) => {
          const isActive = step.id === currentStep;
          const isCompleted = step.id < currentStep;
          const isClickable =
            step.id < currentStep ||
            (allowNextStep && step.id === currentStep + 1) ||
            (allowCurrentStepClick && step.id === currentStep);

          return (
            <li key={step.id} className="flex items-center shrink-0">
              {index > 0 && (
                <ChevronLeft
                  className={cn(
                    "h-4 w-4 shrink-0 mx-0.5 sm:mx-1 text-slate-300 dark:text-slate-600 transition-colors",
                    isCompleted && "text-emerald-500"
                  )}
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  "inline-flex flex-row items-center gap-2 text-sm font-medium px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl transition-all duration-200",
                  isActive &&
                    "text-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-500/20 shadow-sm",
                  isCompleted && "text-slate-700 dark:text-slate-300",
                  !isActive && !isCompleted && "text-slate-400 dark:text-slate-500"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-all",
                    isCompleted && "bg-emerald-500 text-white",
                    isActive &&
                      "bg-emerald-500/20 text-emerald-600 ring-1 ring-emerald-500/30",
                    !isActive &&
                      !isCompleted &&
                      "bg-slate-100 dark:bg-slate-800 text-slate-400"
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : step.id}
                </span>
                {isClickable ? (
                  <Link
                    to={step.path}
                    state={stepState?.[step.id]}
                    className="hover:text-emerald-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:ring-offset-2 rounded-md"
                  >
                    {step.label}
                  </Link>
                ) : (
                  <span>{step.label}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
