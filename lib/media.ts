import { getCloudflareContext } from "@opennextjs/cloudflare";

export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

export const MEDIA_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export function getMedia(): R2Bucket {
  return getCloudflareContext().env.MEDIA;
}
