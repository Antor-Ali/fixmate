import multer from "multer";
import { env } from "../config/env.js";

/**
 * Keep the uploaded file in memory just long enough to send it to ImgBB.
 * Nothing is ever written to the local filesystem.
 */
export const serviceImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxImageBytes,
    files: 1,
  },
}).single("image");
