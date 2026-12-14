import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Search,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  Wrench,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { FeaturedServices } from "@/components/home/featured-services";
import { HeroSearch } from "@/components/home/hero-search";
import { SERVICE_CATEGORIES } from "@/lib/constants";

const trustPoints = [
  {
    icon: BadgeCheck,
    title: "Admin-approved services",
    description: "Every listing is reviewed before it appears in the catalogue.",
  },
  {
    icon: ClipboardList,
    title: "Track every step",
    description: "Follow your repair from requested to accepted, in progress and completed.",
  },
  {
    icon: CreditCard,
    title: "Pay after completion",
    description: "The technician sets a final amount, then you pay securely with Stripe.",
  },
  {
    icon: ShieldCheck,
    title: "Verified accounts",
    description: "Customers, technicians and admins each get the right level of access.",
  },
];

const steps = [
  {
    icon: Search,
    title: "Find a service",
    description: "Search approved repair listings by keyword, category and price.",
  },
  {
    icon: CalendarCheck,
    title: "Book a visit",
    description: "Share your address, preferred date and a short description of the problem.",
  },
  {
    icon: Wrench,
    title: "Get it repaired",
    description: "The technician accepts the request and keeps the status updated as work progresses.",
  },
  {
    icon: CreditCard,
    title: "Pay when it's done",
    description: "Review the final amount after completion and pay through a secure Stripe checkout.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-teal-50/50 to-slate-50">
        <div className="bg-hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-200/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-200/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-teal-700 shadow-sm backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              Smart repair bookings, without the guesswork
            </span>

            <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Broken appliance?
              <br />
              <span className="text-gradient">Consider it fixed.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              FixMate connects you with verified technicians for home appliances and smart devices.
              Compare services, book a convenient visit and pay only after the repair is complete.
            </p>

            <div className="mt-8">
              <HeroSearch />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                No payment up front
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                Real-time repair status
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                Secure checkout
              </span>
            </div>
          </div>

          {/* Hero visual card */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute inset-0 -rotate-3 rounded-[2rem] bg-gradient-to-br from-teal-600 to-cyan-600 opacity-10" />
            <div className="relative rounded-[2rem] border border-white bg-white/90 p-6 shadow-2xl shadow-teal-950/10 backdrop-blur">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-600">
                    Live repair
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold text-slate-900">Split AC servicing</h2>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                  In progress
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  { label: "Request submitted", done: true },
                  { label: "Technician accepted", done: true },
                  { label: "Repair in progress", done: true, active: true },
                  { label: "Completed & paid", done: false },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span
                      className={
                        item.active
                          ? "flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                          : item.done
                            ? "flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-teal-700"
                            : "flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400"
                      }
                    >
                      {item.done ? <CheckCircle2 className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-current" />}
                    </span>
                    <span
                      className={
                        item.done || item.active
                          ? "text-sm font-semibold text-slate-800"
                          : "text-sm text-slate-400"
                      }
                    >
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">Final amount</span>
                  <span className="font-extrabold text-slate-900">$49.99</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Payment</span>
                  <span className="font-bold text-amber-600">Due after completion</span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-600 text-white">
                  <UserRoundCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Verified technician assigned</p>
                  <p className="text-[11px] text-slate-500">Your contact details are shared only with them.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust points */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {trustPoints.map((point) => {
            const Icon = point.icon;
            return (
              <div key={point.title} className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{point.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{point.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
                What can we fix?
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Repairs for the devices you rely on
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                Pick a category to see approved services and starting prices from local technicians.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
            >
              Browse all services
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {SERVICE_CATEGORIES.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.name}
                  href={`/services?category=${encodeURIComponent(category.name)}`}
                  className="card-hover group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 transition group-hover:bg-teal-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">{category.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{category.blurb}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 bg-white py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
              How FixMate works
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Four steps from broken to fixed
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              No phone tag, no surprise charges. You stay in control from the first search to the
              final payment.
            </p>
          </div>

          <div className="relative mt-12 grid gap-6 md:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
                  <span className="absolute right-5 top-5 text-4xl font-extrabold text-slate-200">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md shadow-teal-600/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{step.description}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <Link href="/services" className={buttonClasses({ size: "lg" })}>
              Start browsing
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured services */}
      <section className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
                Just added
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Recently approved services
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                These listings have passed admin review and are ready for booking.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
            >
              View the full catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8">
            <FeaturedServices />
          </div>
        </div>
      </section>

      {/* Technician CTA */}
      <section id="for-technicians" className="scroll-mt-20 bg-slate-900 py-16 sm:py-20">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3.5 py-1.5 text-xs font-bold text-teal-200">
              <Wrench className="h-3.5 w-3.5" />
              For technicians
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Grow your repair business with FixMate.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Publish your services, receive customer requests and manage every repair from one
              dashboard. New listings are reviewed by an admin, so customers can book with
              confidence.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-200">
              {[
                "Upload service images and set your starting price.",
                "Accept requests, update progress and set the final amount.",
                "Track completed jobs and payment history.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register?role=technician"
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                Join as a technician
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white",
                })}
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: ClipboardList,
                title: "One request inbox",
                description: "See every incoming repair with customer contact details and job status.",
              },
              {
                icon: BadgeCheck,
                title: "Approval workflow",
                description: "Edits re-enter review automatically, keeping the marketplace trustworthy.",
              },
              {
                icon: CreditCard,
                title: "Clear payments",
                description: "The customer pays the amount you set after the repair is completed.",
              },
              {
                icon: ShieldCheck,
                title: "Role-based access",
                description: "Your services and requests are visible only to the right accounts.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <Icon className="h-5 w-5 text-teal-300" />
                  <h3 className="mt-3 text-sm font-bold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-600 to-cyan-700 px-6 py-12 text-center shadow-2xl shadow-teal-900/20 sm:px-12">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-cyan-300/20 blur-2xl"
              aria-hidden="true"
            />
            <h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to get that repair sorted?
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-sm text-teal-50 sm:text-base">
              Create a free account, book a verified technician and pay only when the job is
              finished.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className={buttonClasses({
                  variant: "secondary",
                  size: "lg",
                  className: "bg-white text-teal-800 hover:bg-teal-50",
                })}
              >
                Create a customer account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white",
                })}
              >
                Browse services
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
