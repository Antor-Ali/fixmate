import Link from "next/link";
import { Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md shadow-teal-600/25 transition group-hover:bg-teal-700">
        <Wrench className="h-4.5 w-4.5" />
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">FixMate</span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-600">
            Repair, simplified
          </span>
        </span>
      ) : null}
    </Link>
  );
}
