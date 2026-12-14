"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Info,
  MapPin,
  Phone,
  SearchX,
  ShieldCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ServiceImage } from "@/components/services/service-image";
import { RoleGate } from "@/components/auth/role-gate";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage, getErrorStatus } from "@/lib/api/client";
import { createBooking } from "@/lib/api/bookings";
import { getService } from "@/lib/api/services";
import { formatCurrency } from "@/lib/format";
import { oneYearFromTodayInputValue, todayInputValue } from "@/lib/utils";
import type { Service } from "@/lib/types";

const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,19}$/;

const bookingSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(
      PHONE_PATTERN,
      "Phone must contain 7-20 digits and may include spaces, + or -",
    ),
  address: z
    .string()
    .trim()
    .min(10, "Address must be at least 10 characters")
    .max(500, "Address must be at most 500 characters"),
  preferredDate: z
    .string()
    .min(1, "Choose a preferred date")
    .refine(
      (value) => !Number.isNaN(new Date(`${value}T12:00:00`).getTime()),
      "Choose a valid date",
    )
    .refine((value) => {
      const chosen = new Date(`${value}T12:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return chosen.getTime() >= today.getTime();
    }, "Preferred date cannot be in the past")
    .refine((value) => {
      const chosen = new Date(`${value}T12:00:00`);
      const limit = new Date();
      limit.setFullYear(limit.getFullYear() + 1);
      return chosen.getTime() <= limit.getTime();
    }, "Preferred date must be within one year"),
  problemDescription: z
    .string()
    .trim()
    .min(10, "Describe the problem in at least 10 characters")
    .max(1000, "Description must be at most 1000 characters"),
});

type BookingValues = z.infer<typeof bookingSchema>;

function BookingFormSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
      <Skeleton className="h-80 w-full rounded-3xl" />
    </div>
  );
}

function BookingContent({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [minDate, setMinDate] = useState("");
  const [maxDate, setMaxDate] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      phone: "",
      address: "",
      preferredDate: "",
      problemDescription: "",
    },
  });

  useEffect(() => {
    setMinDate(todayInputValue());
    setMaxDate(oneYearFromTodayInputValue());
  }, []);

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

  const onSubmit = handleSubmit(async (values) => {
    if (!service) return;
    try {
      const preferredDate = new Date(`${values.preferredDate}T12:00:00`).toISOString();
      const result = await createBooking({
        serviceId: service._id,
        phone: values.phone.trim(),
        address: values.address.trim(),
        preferredDate,
        problemDescription: values.problemDescription.trim(),
      });
      toast.success(result.message || "Repair request submitted successfully!");
      router.push("/dashboard/bookings");
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to submit your repair request."));
    }
  });

  if (loading) return <BookingFormSkeleton />;

  if (notFound) {
    return (
      <EmptyState
        icon={SearchX}
        title="This service isn't available for booking"
        description="It may have been removed or sent back for admin review. Browse the catalogue to find another approved service."
        action={
          <Link href="/services" className={buttonClasses()}>
            Browse services
          </Link>
        }
      />
    );
  }

  if (error || !service) {
    return <ErrorState message={error || "Unable to load this service."} onRetry={load} />;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
      <form
        onSubmit={onSubmit}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-200/50 sm:p-7"
        noValidate
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-teal-600">
          <CalendarCheck className="h-4 w-4" />
          Repair request
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
          Book {service.title}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          Share a few details so {service.technicianName} can confirm the visit. You won&apos;t be
          charged until the repair is complete.
        </p>

        <div className="mt-6 space-y-4">
          <Field
            label="Contact phone"
            htmlFor="phone"
            error={errors.phone?.message}
            required
            hint="The technician will use this number to coordinate the visit."
          >
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+1 555 010 2030"
                className="pl-10"
                aria-invalid={Boolean(errors.phone)}
                {...register("phone")}
              />
            </div>
          </Field>

          <Field
            label="Service address"
            htmlFor="address"
            error={errors.address?.message}
            required
            hint="Include street, building and any access notes."
          >
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <Textarea
                id="address"
                rows={3}
                autoComplete="street-address"
                placeholder="e.g. 24 Willow Street, Apt 3B, Downtown"
                className="pl-10"
                aria-invalid={Boolean(errors.address)}
                {...register("address")}
              />
            </div>
          </Field>

          <Field
            label="Preferred date"
            htmlFor="preferredDate"
            error={errors.preferredDate?.message}
            required
            hint="Choose a date within the next year. The technician will confirm the exact time."
          >
            <Input
              id="preferredDate"
              type="date"
              min={minDate || undefined}
              max={maxDate || undefined}
              aria-invalid={Boolean(errors.preferredDate)}
              {...register("preferredDate")}
            />
          </Field>

          <Field
            label="What needs fixing?"
            htmlFor="problemDescription"
            error={errors.problemDescription?.message}
            required
            hint="Describe the symptoms, how long it has been happening and anything you've already tried."
          >
            <Textarea
              id="problemDescription"
              rows={5}
              placeholder="e.g. The washing machine drains but won't spin, and it makes a loud knocking sound during the cycle."
              aria-invalid={Boolean(errors.problemDescription)}
              {...register("problemDescription")}
            />
          </Field>
        </div>

        <Button type="submit" loading={isSubmitting} size="lg" className="mt-6 w-full">
          {isSubmitting ? "Submitting request…" : "Submit repair request"}
        </Button>
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
          You can cancel this request from your dashboard while it is still marked as requested.
        </p>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <ServiceImage
            src={service.image}
            alt={service.title}
            className="aspect-[16/9] w-full"
          />
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{service.category}</Badge>
              <Badge tone="emerald">
                <ShieldCheck className="h-3.5 w-3.5" />
                Approved
              </Badge>
            </div>
            <h2 className="mt-3 text-lg font-extrabold leading-snug text-slate-900">
              <Link href={`/services/${service._id}`} className="hover:text-teal-700">
                {service.title}
              </Link>
            </h2>

            <div className="mt-2 flex items-end gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Starting at
              </span>
              <span className="text-xl font-extrabold text-slate-900">
                {formatCurrency(service.price)}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <Avatar name={service.technicianName} src={service.technicianImage} />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Technician
                </p>
                <p className="truncate text-sm font-bold text-slate-900">
                  {service.technicianName}
                </p>
              </div>
            </div>

            {user ? (
              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <p>
                  Requesting as{" "}
                  <span className="font-semibold text-slate-700">{user.name}</span>
                </p>
                <p className="truncate">
                  Contact email <span className="font-semibold text-slate-700">{user.email}</span>
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/50">
          <h2 className="text-sm font-bold text-slate-900">How payment works</h2>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-500">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
              No upfront payment is taken when you submit this request.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
              The technician sets the final amount when the repair is completed.
            </li>
            <li className="flex items-start gap-2">
              <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
              You then pay securely through Stripe from your dashboard.
            </li>
          </ul>
          <Link
            href={`/services/${service._id}`}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to service details
          </Link>
        </div>
      </aside>
    </div>
  );
}

export function BookingForm({ serviceId }: { serviceId: string }) {
  return (
    <RoleGate roles={["customer"]}>
      <BookingContent serviceId={serviceId} />
    </RoleGate>
  );
}
