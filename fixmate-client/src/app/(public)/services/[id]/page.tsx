import type { Metadata } from "next";
import { Suspense } from "react";
import { ServiceDetailSkeleton, ServiceDetailView } from "@/components/services/service-detail";

export const metadata: Metadata = {
  title: "Service details",
  description:
    "View approved repair service details, starting price and the technician before booking on FixMate.",
};

async function ServiceDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ServiceDetailView serviceId={id} />;
}

export default function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ServiceDetailSkeleton />}>
      <ServiceDetailLoader params={params} />
    </Suspense>
  );
}
