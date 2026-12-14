import { Check, X, Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";

const steps = [
  { key: "requested", label: "Requested" },
  { key: "accepted", label: "Accepted" },
  { key: "in-progress", label: "In progress" },
  { key: "completed", label: "Completed" },
] as const;

const stepIndex: Partial<Record<BookingStatus, number>> = {
  requested: 0,
  accepted: 1,
  "in-progress": 2,
  completed: 3,
};

export function BookingTimeline({ status }: { status: BookingStatus }) {
  if (status === "rejected" || status === "cancelled") {
    const rejected = status === "rejected";
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <Check className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-semibold text-slate-600">Requested</span>
        </div>
        <span
          className={cn(
            "h-0.5 w-8 rounded-full",
            rejected ? "bg-rose-200" : "bg-slate-200",
          )}
        />
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full",
              rejected ? "bg-rose-100 text-rose-600" : "bg-slate-200 text-slate-500",
            )}
          >
            {rejected ? <X className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
          </span>
          <span
            className={cn(
              "text-xs font-semibold",
              rejected ? "text-rose-600" : "text-slate-500",
            )}
          >
            {rejected ? "Rejected by technician" : "Cancelled"}
          </span>
        </div>
      </div>
    );
  }

  const current = stepIndex[status] ?? 0;

  return (
    <ol className="flex items-center" aria-label="Booking progress">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step.key}
            className={cn("flex items-center", index < steps.length - 1 && "flex-1")}
            aria-current={active ? "step" : undefined}
          >
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-4",
                  done && "bg-teal-100 text-teal-700 ring-teal-50",
                  active && "bg-teal-600 text-white ring-teal-100",
                  !done && !active && "bg-slate-100 text-slate-400 ring-slate-50",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "whitespace-nowrap text-[10px] font-semibold sm:text-[11px]",
                  active ? "text-teal-700" : done ? "text-slate-600" : "text-slate-400",
                )}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span
                className={cn(
                  "mx-1 mb-5 h-0.5 flex-1 rounded-full sm:mx-2",
                  index < current ? "bg-teal-300" : "bg-slate-200",
                )}
                aria-hidden="true"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
