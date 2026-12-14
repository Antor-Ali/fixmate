"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { AlertCircle, Eye, EyeOff, UserPlus, UserRound, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage } from "@/lib/api/client";
import { cn, isInternalPath } from "@/lib/utils";

const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,19}$/;

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be at most 80 characters"),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .max(254, "Email is too long")
      .email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || PHONE_PATTERN.test(value),
        "Phone must contain 7-20 digits and may include spaces, + or -",
      ),
    area: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || (value.length >= 2 && value.length <= 100),
        "Area must be between 2 and 100 characters",
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type RegisterValues = z.infer<typeof registerSchema>;
type SignupRole = "customer" | "technician";

function safeNext(value: string | null) {
  if (!value || !isInternalPath(value)) return "/dashboard";
  if (value.startsWith("/login") || value.startsWith("/register")) return "/dashboard";
  return value;
}

const roleOptions: {
  value: SignupRole;
  title: string;
  description: string;
  icon: typeof UserRound;
}[] = [
  {
    value: "customer",
    title: "I need a repair",
    description: "Book services and pay after completion.",
    icon: UserRound,
  },
  {
    value: "technician",
    title: "I'm a technician",
    description: "List services and manage repair requests.",
    icon: Wrench,
  },
];

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNext(searchParams.get("next"));
  const initialRole: SignupRole =
    searchParams.get("role") === "technician" ? "technician" : "customer";

  const { user, loading, signUp } = useAuth();
  const [role, setRole] = useState<SignupRole>(initialRole);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const queryRole = searchParams.get("role");
    if (queryRole === "technician" || queryRole === "customer") {
      setRole(queryRole);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!loading && user) {
      router.replace(nextPath);
    }
  }, [loading, user, nextPath, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      area: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await signUp({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role,
        phone: values.phone.trim() || undefined,
        area: values.area.trim() || undefined,
      });
      toast.success(`Welcome to FixMate, ${created.name.split(" ")[0]}!`);
      router.replace(nextPath);
    } catch (error) {
      const message = getErrorMessage(error, "Unable to create your account. Please try again.");
      setFormError(message);
      toast.error(message);
    }
  });

  const loginHref =
    nextPath !== "/dashboard" ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {formError ? (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div>
        <p className="text-sm font-medium text-slate-700">
          I want to join as<span className="ml-0.5 text-rose-500">*</span>
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Account type">
          {roleOptions.map((option) => {
            const Icon = option.icon;
            const selected = role === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setRole(option.value)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 text-left transition",
                  selected
                    ? "border-teal-500 bg-teal-50/80 ring-4 ring-teal-500/10"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    selected ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500",
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900">{option.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                    {option.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Field label="Full name" htmlFor="name" error={errors.name?.message} required>
        <Input
          id="name"
          autoComplete="name"
          placeholder="e.g. Alex Morgan"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
      </Field>

      <Field label="Email address" htmlFor="email" error={errors.email?.message} required>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Password" htmlFor="password" error={errors.password?.message} required>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="pr-11"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Field
          label="Confirm password"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          required
        >
          <Input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repeat password"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Phone number"
          htmlFor="phone"
          error={errors.phone?.message}
          optional
          hint="Shown to your technician on bookings."
        >
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+1 555 010 2030"
            aria-invalid={Boolean(errors.phone)}
            {...register("phone")}
          />
        </Field>

        <Field
          label={role === "technician" ? "Service area" : "Area"}
          htmlFor="area"
          error={errors.area?.message}
          optional
          hint={role === "technician" ? "Where you provide repairs." : "Your neighborhood or city."}
        >
          <Input
            id="area"
            autoComplete="address-level2"
            placeholder="e.g. Downtown"
            aria-invalid={Boolean(errors.area)}
            {...register("area")}
          />
        </Field>
      </div>

      {role === "technician" ? (
        <p className="rounded-xl border border-teal-100 bg-teal-50/60 px-3.5 py-3 text-xs leading-relaxed text-teal-800">
          Technician accounts can create services right away. Each new or edited service is
          reviewed by an admin before it appears in the public catalogue.
        </p>
      ) : null}

      <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
        {!isSubmitting ? <UserPlus className="h-4 w-4" /> : null}
        {isSubmitting
          ? "Creating account…"
          : role === "technician"
            ? "Create technician account"
            : "Create customer account"}
      </Button>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href={loginHref} className="font-bold text-teal-700 hover:text-teal-800">
          Sign in
        </Link>
      </p>
    </form>
  );
}
