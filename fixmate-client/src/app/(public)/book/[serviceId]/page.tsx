import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingForm } from "@/components/bookings/booking-form";
import { FullScreenLoader } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Book a repair",
  description:
    "Submit a repair request on FixMate. Share your contact details, address and preferred date, then track the job from your dashboard.",
};

async function BookingLoader({ params }: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await params;
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <BookingForm serviceId={serviceId} />
    </div>
  );
}

export default function BookServicePage({
  params,
}: {
  params: Promise<{ serviceId: string }>;
}) {
  return (
    <Suspense fallback={<FullScreenLoader label="Preparing your booking…" />}>
      <BookingLoader params={params} />
    </Suspense>
  );
}
