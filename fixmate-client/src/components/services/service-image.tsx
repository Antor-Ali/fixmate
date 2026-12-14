"use client";

import { useEffect, useState } from "react";
import { Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Service images can come from any HTTPS host (ImgBB by default), so a plain
 * <img> is used instead of next/image's host allow-list. Includes a graceful
 * fallback when the image is missing or fails to load.
 */
export function ServiceImage({
  src,
  alt,
  className,
  iconClassName,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-teal-50 via-slate-100 to-cyan-50 text-teal-600",
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <Wrench className={cn("h-10 w-10 opacity-50", iconClassName)} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={cn("object-cover", className)}
      onError={() => setFailed(true)}
    />
  );
}
