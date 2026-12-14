"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/layout/logo";

export function SiteFooter() {
  // Rendered after mount so prerendering never captures a stale build-time year.
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-slate-500">
            Book verified repair technicians for your home appliances and smart devices. Clear
            pricing, real-time updates and payment only after the job is complete.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-900">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li>
              <Link href="/services" className="transition hover:text-teal-700">
                Browse services
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="transition hover:text-teal-700">
                How it works
              </Link>
            </li>
            <li>
              <Link href="/register" className="transition hover:text-teal-700">
                Create an account
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition hover:text-teal-700">
                Sign in
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-900">
            For technicians
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li>
              <Link href="/register?role=technician" className="transition hover:text-teal-700">
                Join as a technician
              </Link>
            </li>
            <li>
              <Link href="/dashboard/services" className="transition hover:text-teal-700">
                Manage your services
              </Link>
            </li>
            <li>
              <Link href="/#for-technicians" className="transition hover:text-teal-700">
                Why FixMate
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-900">
            Contact
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-600" />
              support@fixmate.app
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-teal-600" />
              +1 (555) 010-2030
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-600" />
              Serving your local area
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {year} FixMate. All rights reserved.</p>
          <p>Repairs you can track. Payments you can trust.</p>
        </div>
      </div>
    </footer>
  );
}
