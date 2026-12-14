"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Info,
  SearchX,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { ServiceCard } from "@/components/services/service-card";
import { ServiceImage } from "@/components/services/service-image";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage, getErrorStatus } from "@/lib/api/client";
import { getService, listServices } from "@/lib/api/services";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Service } from "@/lib/types";

const steps = [
  {
    icon: ClipboardList,
    title: "Send a repair request",
    description: "Tell the technician what's wrong, where you are and when works for you.",
  },
  {
    icon: CalendarCheck,
    title: "Get accepted",
    description: "The technician accepts your request and confirms the visit.",
  },
  {
    icon: Wrench,
    title: "Track the repair",
    description: "Watch progress move from accepted to in progress to completed.",
  },
  {
    icon: CreditCard,
    title: "Pay after completion",
    description: "Once completed, review the final amount and pay securely with Stripe.",
  },
];

export function ServiceDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-4 w-48" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <Skeleton className="aspect-[16/10] w-full rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function RelatedServices({ category, currentId }: { category: string; currentId: string }) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listServices({ category, limit: 4, sort: "newest" })
      .then((result) => {
        if (!active) return;
        setServices(result.data.filter((item) => item._id !== currentId).slice(0, 3));
      })
      .catch(() => {
        if (active) setServices([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, currentId]);

  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="skeleton aspect-[16/10] w-full rounded-none" />
            <div className="space-y-3 p-5">
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (services.length === 0) return null;

  return (
    <section className="mt-14 border-t border-slate-200 pt-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
            More in {category}
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Other services you might need
          </h2>
        </div>
        <Link
          href={`/services?category=${encodeURIComponent(category)}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
        >
          View all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service._id} service={service} />
        ))}
      </div>
    </section>
  );
}

export function ServiceDetailView({ serviceId }: { serviceId: string }) {
  const { user, loading: authLoading } = useAuth();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const result = await getService(serviceId);
      setService(result);
    } catch (err) {
      const status = getErrorStatus(err);
      if (status === 404 || status === 400) {
        setNotFound(true);
        setService(null);
      } else {
        setError(getErrorMessage(err, "Unable to load this service."));
      }
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <ServiceDetailSkeleton />;

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={SearchX}
          title="This service isn't available"
          description="The service may have been removed, or it is awaiting admin approval. Browse the catalogue to find another approved service."
          action={
            <Link href="/services" className={buttonClasses()}>
              Browse services
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <ErrorState message={error || "Unable to load this service."} onRetry={load} />
      </div>
    );
  }

  const bookHref = `/book/${service._id}`;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-teal-700">
          Home
        </Link>
        <span className="text-slate-300">/</span>
        <Link href="/services" className="hover:text-teal-700">
          Services
        </Link>
        <span className="text-slate-300">/</span>
        <Link
          href={`/services?category=${encodeURIComponent(service.category)}`}
          className="hover:text-teal-700"
        >
          {service.category}
        </Link>
        <span className="text-slate-300">/</span>
        <span className="truncate text-slate-700">{service.title}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-2 shadow-sm shadow-slate-200/50">
          <ServiceImage
            src={service.image}
            alt={service.title}
            className="aspect-[16/10] w-full rounded-[1.25rem]"
            iconClassName="h-16 w-16"
          />
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-200/50 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="teal">{service.category}</Badge>
            <Badge tone="emerald">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin approved
            </Badge>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {service.title}
          </h1>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Starting at
            </span>
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {formatCurrency(service.price)}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            The final price is confirmed by the technician when the repair is completed.
          </p>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              About this service
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {service.description}
            </p>
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <Avatar name={service.technicianName} src={service.technicianImage} size="lg" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Your technician
              </p>
              <p className="truncate text-sm font-bold text-slate-900">{service.technicianName}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Listed on FixMate since {formatDate(service.createdAt)}
              </p>
            </div>
          </div>

          <div className="mt-6">
            {authLoading ? (
              <div className="skeleton h-12 w-full rounded-xl" />
            ) : !user ? (
              <div className="space-y-2.5">
                <Link
                  href={`/login?next=${encodeURIComponent(bookHref)}`}
                  className={buttonClasses({ size: "lg", className: "w-full" })}
                >
                  Sign in to book this service
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="text-center text-xs text-slate-500">
                  New to FixMate?{" "}
                  <Link
                    href={`/register?next=${encodeURIComponent(bookHref)}`}
                    className="font-bold text-teal-700 hover:text-teal-800"
                  >
                    Create an account
                  </Link>
                </p>
              </div>
            ) : user.role === "customer" ? (
              <div className="space-y-2.5">
                <Link
                  href={bookHref}
                  className={buttonClasses({ size: "lg", className: "w-full" })}
                >
                  <CalendarCheck className="h-4 w-4" />
                  Book this service
                </Link>
                <p className="text-center text-xs text-slate-500">
                  No payment now — you pay after the repair is complete.
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Only customer accounts can book services. You are signed in as a{" "}
                  {user.role}.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-200/50 sm:p-7">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
            How booking works
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Everything is tracked in your FixMate dashboard from request to payment.
          </p>
          <ol className="mt-6 grid gap-5 sm:grid-cols-2">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="flex gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      <span className="mr-1.5 text-teal-600">{index + 1}.</span>
                      {step.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-200/50 sm:p-7">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
            What&apos;s included
          </h2>
          <ul className="mt-5 space-y-3.5 text-sm text-slate-600">
            {[
              "A verified technician account handles your repair.",
              "You can cancel your request for free while it is still awaiting acceptance.",
              "The technician sets the final amount only when the work is complete.",
              "Card payments are processed securely by Stripe — FixMate never stores card details.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/services"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all services
          </Link>
        </div>
      </div>

      <RelatedServices category={service.category} currentId={service._id} />
    </div>
  );
}
