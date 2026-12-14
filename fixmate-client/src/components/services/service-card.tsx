import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ServiceImage } from "@/components/services/service-image";
import { formatCurrency } from "@/lib/format";
import type { Service } from "@/lib/types";

export function ServiceCard({ service }: { service: Service }) {
  return (
    <Link
      href={`/services/${service._id}`}
      className="card-hover group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <ServiceImage
          src={service.image}
          alt={service.title}
          className="h-full w-full transition duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute left-3 top-3">
          <Badge tone="teal" className="bg-white/95 shadow-sm backdrop-blur">
            {service.category}
          </Badge>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition group-hover:text-teal-700">
          {service.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {service.description}
        </p>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Avatar size="sm" name={service.technicianName} src={service.technicianImage} />
          <span className="truncate">
            by <span className="font-semibold text-slate-700">{service.technicianName}</span>
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Starting at
            </p>
            <p className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900">
              {formatCurrency(service.price)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">
            View details
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ServiceCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
      <div className="skeleton aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-5/6" />
        <div className="flex items-center justify-between pt-3">
          <div className="skeleton h-8 w-20" />
          <div className="skeleton h-4 w-24" />
        </div>
      </div>
    </div>
  );
}

export function ServicesGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <ServiceCardSkeleton key={index} />
      ))}
    </div>
  );
}
