import { Badge, type BadgeTone } from "@/components/ui/badge";
import { BOOKING_STATUS_LABEL } from "@/lib/format";
import type { ApprovalStatus, BookingStatus, PaymentStatus, Role } from "@/lib/types";

const bookingTones: Record<BookingStatus, BadgeTone> = {
  requested: "amber",
  accepted: "blue",
  "in-progress": "indigo",
  completed: "emerald",
  rejected: "rose",
  cancelled: "slate",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={bookingTones[status] || "neutral"}>{BOOKING_STATUS_LABEL[status] || status}</Badge>;
}

const paymentTones: Record<PaymentStatus, BadgeTone> = {
  paid: "emerald",
  unpaid: "amber",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge tone={paymentTones[status] || "neutral"}>
      {status === "paid" ? "Paid" : "Unpaid"}
    </Badge>
  );
}

const approvalTones: Record<ApprovalStatus, BadgeTone> = {
  pending: "amber",
  approved: "emerald",
  rejected: "rose",
};

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const labels: Record<ApprovalStatus, string> = {
    pending: "Pending review",
    approved: "Approved",
    rejected: "Rejected",
  };
  return <Badge tone={approvalTones[status] || "neutral"}>{labels[status] || status}</Badge>;
}

const roleTones: Record<Role, BadgeTone> = {
  customer: "teal",
  technician: "blue",
  admin: "violet",
};

const roleLabels: Record<Role, string> = {
  customer: "Customer",
  technician: "Technician",
  admin: "Admin",
};

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={roleTones[role] || "neutral"}>{roleLabels[role] || role}</Badge>;
}
