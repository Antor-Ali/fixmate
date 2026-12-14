"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, PackageOpen } from "lucide-react";
import { ServiceCard, ServiceCardSkeleton } from "@/components/services/service-card";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";
import { listServices } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/api/client";
import type { Service } from "@/lib/types";

export function FeaturedServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listServices({ limit: 6, sort: "newest" });
      setServices(result.data);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load featured services."));
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <ServiceCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (services.length === 0) {
    return (
      <EmptyState
        icon={PackageOpen}
        title="No services have been approved yet"
        description="Technicians are setting up their listings. Register as a technician to publish the first service."
        action={
          <Link href="/register?role=technician" className={buttonClasses({ variant: "outline" })}>
            Join as a technician
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </div>
  );
}
