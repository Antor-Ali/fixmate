import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/layout/logo";

const highlights = [
  {
    title: "Book verified technicians",
    description: "Every service is reviewed by an admin before customers can book it.",
  },
  {
    title: "Track the repair in real time",
    description: "Follow each request from requested to accepted, in progress and completed.",
  },
  {
    title: "Pay only after completion",
    description: "The technician sets the final amount, then you pay securely through Stripe.",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-white via-teal-50/40 to-slate-50">
      <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8 lg:py-16">
        <div className="order-2 hidden rounded-3xl bg-slate-900 p-8 text-white shadow-2xl shadow-slate-900/20 lg:order-1 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-200">
            <BadgeCheck className="h-3.5 w-3.5" />
            FixMate accounts
          </div>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight">
            One account.
            <br />
            Repairs without the runaround.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Whether you need something fixed or you fix things for a living, FixMate keeps every
            request, status update and payment in one place.
          </p>

          <ul className="mt-8 space-y-5">
            {highlights.map((item) => (
              <li key={item.title} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-400" />
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-400">
            FixMate — repairs you can track, payments you can trust.
          </p>
        </div>

        <div className="order-1 lg:order-2">
          <div className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
            <div className="lg:hidden">
              <Logo href="/" />
            </div>
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 lg:mt-0">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            <div className="mt-6">{children}</div>
            {footer ? (
              <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
                {footer}
              </div>
            ) : null}
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            <Link href="/" className="font-semibold text-slate-500 hover:text-teal-700">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
