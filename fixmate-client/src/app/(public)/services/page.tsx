import type { Metadata } from "next";
import { Suspense } from "react";
import { ServicesBrowser } from "@/components/services/services-browser";
import { ServicesGridSkeleton } from "@/components/services/service-card";

export const metadata: Metadata = {
  title: "Browse repair services",
  description:
    "Search approved repair services by category, price and technician. Book a verified expert and pay after the repair is complete.",
};

export default function ServicesPage() {
  return (
    <div className="bg-slate-50">
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
            Service catalogue
          </p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Find the right expert for the job.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Browse admin-approved repair services from verified technicians. Compare categories
            and starting prices, then book a visit that works for you.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<ServicesGridSkeleton />}>
          <ServicesBrowser />
        </Suspense>
      </section>
    </div>
  );
}
