"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { AlertCircle, IdCard, Lock, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { RoleBadge } from "@/components/ui/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { getErrorMessage } from "@/lib/api/client";
import { formatDate, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";

const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,19}$/;

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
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
  bio: z.string().trim().max(500, "Bio must be at most 500 characters"),
  image: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isHttpsUrl(value),
      "Profile image must be a valid HTTPS URL",
    ),
});

type ProfileValues = z.infer<typeof profileSchema>;

export function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      phone: "",
      area: "",
      bio: "",
      image: "",
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name || "",
      phone: user.phone || "",
      area: user.area || "",
      bio: user.bio || "",
      image: user.image || "",
    });
  }, [user, reset]);

  const nameValue = useWatch({ control, name: "name" });
  const imageValue = useWatch({ control, name: "image" });
  const bioValue = useWatch({ control, name: "bio" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await updateProfile({
        name: values.name.trim(),
        phone: values.phone.trim(),
        area: values.area.trim(),
        bio: values.bio.trim(),
        image: values.image.trim(),
      });
      toast.success("Profile updated successfully.");
    } catch (err) {
      const message = getErrorMessage(err, "Unable to update your profile.");
      setFormError(message);
      toast.error(message);
    }
  });

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile settings"
        description="Keep your contact details current so customers and technicians can reach you."
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <form
          onSubmit={onSubmit}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/50 sm:p-6"
          noValidate
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-teal-600">
            <UserRound className="h-4 w-4" />
            Personal details
          </div>

          <div className="mt-5 flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <Avatar name={nameValue || user.name} src={imageValue || user.image} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{nameValue || user.name}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
              <div className="mt-1.5">
                <RoleBadge role={user.role} />
              </div>
            </div>
          </div>

          {formError ? (
            <div
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="mt-5 space-y-4">
            <Field label="Full name" htmlFor="profile-name" error={errors.name?.message} required>
              <Input
                id="profile-name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Phone number"
                htmlFor="profile-phone"
                error={errors.phone?.message}
                optional
                hint="Shown to technicians on your bookings."
              >
                <Input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+1 555 010 2030"
                  aria-invalid={Boolean(errors.phone)}
                  {...register("phone")}
                />
              </Field>

              <Field
                label={user.role === "technician" ? "Service area" : "Area"}
                htmlFor="profile-area"
                error={errors.area?.message}
                optional
                hint="Neighborhood or city."
              >
                <Input
                  id="profile-area"
                  autoComplete="address-level2"
                  placeholder="e.g. Downtown"
                  aria-invalid={Boolean(errors.area)}
                  {...register("area")}
                />
              </Field>
            </div>

            <Field
              label="Profile image URL"
              htmlFor="profile-image"
              error={errors.image?.message}
              optional
              hint="Must be an HTTPS image URL. Leave blank to remove your photo."
            >
              <Input
                id="profile-image"
                type="url"
                placeholder="https://i.ibb.co/…"
                aria-invalid={Boolean(errors.image)}
                {...register("image")}
              />
            </Field>

            <Field
              label="About you"
              htmlFor="profile-bio"
              error={errors.bio?.message}
              optional
              hint={`${String(bioValue || "").length}/500 characters`}
            >
              <Textarea
                id="profile-bio"
                rows={4}
                placeholder={
                  user.role === "technician"
                    ? "Tell customers about your experience, specialties and typical availability."
                    : "Anything a technician should know when visiting."
                }
                aria-invalid={Boolean(errors.bio)}
                {...register("bio")}
              />
            </Field>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="text-xs text-slate-400">
              {isDirty ? "You have unsaved changes." : "Your profile is up to date."}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || isSubmitting}
                onClick={() =>
                  reset({
                    name: user.name || "",
                    phone: user.phone || "",
                    area: user.area || "",
                    bio: user.bio || "",
                    image: user.image || "",
                  })
                }
              >
                Reset
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {!isSubmitting ? <Save className="h-4 w-4" /> : null}
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/50">
            <h2 className="text-sm font-bold text-slate-900">Account information</h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Email</dt>
                  <dd className="break-all font-semibold text-slate-800">{user.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs text-slate-400">Role</dt>
                  <dd className="mt-0.5">
                    <RoleBadge role={user.role} />
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <IdCard className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Member since</dt>
                  <dd className="font-semibold text-slate-800">{formatDate(user.createdAt)}</dd>
                </div>
              </div>
            </dl>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Email and role are protected. Contact an administrator if either needs to change.
            </p>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-5 text-xs leading-relaxed text-teal-800">
            <p className="font-bold text-teal-900">Account ID</p>
            <p className="mt-1 break-all font-mono text-[11px] text-teal-700" title={user.id}>
              {shortId(user.id, 12)}
            </p>
            <p className={cn("mt-3", "text-teal-700")}>
              {user.role === "technician"
                ? "Your name and profile image are displayed on each of your approved service listings."
                : "Your name, phone and address are shared only with the technician assigned to your repair."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
