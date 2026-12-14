"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { AlertCircle, ImagePlus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { ServiceImage } from "@/components/services/service-image";
import { getErrorMessage } from "@/lib/api/client";
import {
  createService,
  updateService,
  uploadServiceImage,
} from "@/lib/api/services";
import { CATEGORY_NAMES } from "@/lib/constants";
import type { Service } from "@/lib/types";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const serviceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(120, "Title must be at most 120 characters"),
  category: z
    .string()
    .trim()
    .min(2, "Category must be at least 2 characters")
    .max(50, "Category must be at most 50 characters"),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description must be at most 2000 characters"),
  price: z
    .string()
    .trim()
    .min(1, "Price is required")
    .refine((value) => Number.isFinite(Number(value)), "Enter a valid price")
    .refine((value) => Number(value) > 0, "Price must be greater than zero")
    .refine((value) => Number(value) <= 100000, "Price is too large (maximum 100000)")
    .refine(
      (value) => Math.abs(Number(value) * 100 - Math.round(Number(value) * 100)) < 1e-6,
      "Price can have at most 2 decimal places",
    ),
  image: z
    .string()
    .trim()
    .min(1, "Upload an image or paste an HTTPS URL")
    .refine(isHttpsUrl, "Image must be a valid HTTPS URL"),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

export function ServiceFormModal({
  open,
  service,
  onClose,
  onSaved,
}: {
  open: boolean;
  service: Service | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = Boolean(service);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      title: "",
      category: "",
      description: "",
      price: "",
      image: "",
    },
  });

  const imageValue = useWatch({ control, name: "image" });

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (service) {
      reset({
        title: service.title,
        category: service.category,
        description: service.description,
        price: String(service.price),
        image: service.image,
      });
    } else {
      reset({ title: "", category: "", description: "", price: "", image: "" });
    }
  }, [open, service, reset]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Choose a JPEG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image is too large. Maximum size is 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadServiceImage(file);
      setValue("image", uploaded.url, { shouldValidate: true, shouldDirty: true });
      toast.success("Image uploaded.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Image upload failed. Please try again."));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload = {
      title: values.title.trim(),
      category: values.category.trim(),
      description: values.description.trim(),
      price: Number(values.price),
      image: values.image.trim(),
    };

    try {
      if (service) {
        await updateService(service._id, payload);
        toast.success("Service updated and sent for admin approval.");
      } else {
        await createService(payload);
        toast.success("Service created and sent for admin approval.");
      }
      onSaved();
      onClose();
    } catch (err) {
      const message = getErrorMessage(err, "Unable to save this service.");
      setFormError(message);
      toast.error(message);
    }
  });

  return (
    <Modal
      open={open}
      onClose={isSubmitting || uploading ? () => undefined : onClose}
      title={editing ? "Edit service" : "Add a new service"}
      description={
        editing
          ? "Saving your changes sends this service back to the admin review queue."
          : "Describe the repair you offer. New services appear in the catalogue after an admin approves them."
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting || uploading}>
            Cancel
          </Button>
          <Button onClick={() => void onSubmit()} loading={isSubmitting} disabled={uploading}>
            {isSubmitting
              ? "Saving…"
              : editing
                ? "Save changes"
                : "Create service"}
          </Button>
        </>
      }
    >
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

        <Field label="Service title" htmlFor="service-title" error={errors.title?.message} required>
          <Input
            id="service-title"
            placeholder="e.g. Split AC deep cleaning and gas refill"
            aria-invalid={Boolean(errors.title)}
            {...register("title")}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Category"
            htmlFor="service-category"
            error={errors.category?.message}
            required
            hint="Pick a suggestion or type your own."
          >
            <Input
              id="service-category"
              list="service-category-options"
              placeholder="e.g. Air Conditioner"
              aria-invalid={Boolean(errors.category)}
              {...register("category")}
            />
            <datalist id="service-category-options">
              {CATEGORY_NAMES.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </Field>

          <Field
            label="Starting price"
            htmlFor="service-price"
            error={errors.price?.message}
            required
            hint="In USD, up to 2 decimal places."
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                $
              </span>
              <Input
                id="service-price"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="100000"
                step="0.01"
                placeholder="49.99"
                className="pl-8"
                aria-invalid={Boolean(errors.price)}
                {...register("price")}
              />
            </div>
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor="service-description"
          error={errors.description?.message}
          required
          hint="Explain what the repair includes, what's covered and anything customers should know."
        >
          <Textarea
            id="service-description"
            rows={5}
            placeholder="Describe the service, what's included and how long it usually takes…"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
        </Field>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="service-image" className="text-sm font-medium text-slate-700">
              Service image<span className="ml-0.5 text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400">JPEG, PNG, WebP or GIF · max 5 MB</span>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center">
            <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white sm:w-36">
              {imageValue ? (
                <>
                  <ServiceImage src={imageValue} alt="Service preview" className="h-full w-full" />
                  <button
                    type="button"
                    onClick={() => setValue("image", "", { shouldValidate: true })}
                    className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white transition hover:bg-slate-900"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-300">
                  <ImagePlus className="h-7 w-7" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {!uploading ? <Upload className="h-3.5 w-3.5" /> : null}
                  {uploading ? "Uploading…" : imageValue ? "Replace image" : "Upload image"}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) => void handleFileChange(event)}
                />
              </div>

              <Input
                id="service-image"
                type="url"
                placeholder="https://i.ibb.co/…"
                aria-invalid={Boolean(errors.image)}
                {...register("image")}
              />
            </div>
          </div>
          {errors.image ? (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {errors.image.message}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
