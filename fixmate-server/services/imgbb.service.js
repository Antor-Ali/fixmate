import { env, isImgbbConfigured } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";
const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Detect the real image type from magic bytes. Client-provided MIME types are
 * not trusted, and only four common raster formats are accepted.
 */
export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.subarray(0, 6).toString("ascii") === "GIF87a" ||
    buffer.subarray(0, 6).toString("ascii") === "GIF89a"
  ) {
    return "image/gif";
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function decodeBase64Image(dataUri) {
  if (typeof dataUri !== "string") {
    throw ApiError.badRequest("Image is required");
  }
  const match = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    dataUri.trim(),
  );
  if (!match) {
    throw ApiError.badRequest(
      "JSON uploads must contain a JPEG, PNG, WebP or GIF base64 data URL",
    );
  }
  const buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  if (buffer.length === 0) {
    throw ApiError.badRequest("Image data is empty");
  }
  return buffer;
}

function validateImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw ApiError.badRequest("Image is required");
  }
  if (buffer.length > env.maxImageBytes) {
    throw new ApiError(
      413,
      `Image is too large. Maximum size is ${env.maxImageSizeMb} MB`,
    );
  }
  const mimeType = detectImageType(buffer);
  if (!mimeType) {
    throw ApiError.badRequest("Only JPEG, PNG, WebP and GIF images are allowed");
  }
  return mimeType;
}

/**
 * Upload an image buffer to ImgBB and return its hosted HTTPS URL.
 * The API key never leaves the server.
 */
export async function uploadImageToImgbb(buffer) {
  if (!isImgbbConfigured()) {
    throw ApiError.serviceUnavailable(
      "Image uploads are not configured. Set IMGBB_API_KEY on the server.",
    );
  }

  const mimeType = validateImage(buffer);
  const extension = ALLOWED_TYPES[mimeType];

  const form = new FormData();
  form.append("image", new Blob([buffer], { type: mimeType }), `fixmate.${extension}`);
  form.append("name", `fixmate_${Date.now()}`);

  let response;
  try {
    response = await fetch(
      `${IMGBB_UPLOAD_URL}?key=${encodeURIComponent(env.imgbbApiKey)}`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(20000),
      },
    );
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new ApiError(504, "Image upload timed out. Please try again.");
    }
    throw new ApiError(502, "Could not reach the image hosting service");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(502, "Image hosting service returned an invalid response");
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      502,
      payload?.error?.message
        ? `Image upload failed: ${String(payload.error.message).slice(0, 200)}`
        : "Image upload failed",
    );
  }

  const url = payload?.data?.url || payload?.data?.display_url;
  if (typeof url !== "string" || !url.startsWith("https://")) {
    throw new ApiError(502, "Image hosting service did not return a valid URL");
  }

  return {
    url,
    displayUrl: payload?.data?.display_url || url,
    width: payload?.data?.width ?? null,
    height: payload?.data?.height ?? null,
    size: payload?.data?.size ?? buffer.length,
    mimeType,
  };
}
