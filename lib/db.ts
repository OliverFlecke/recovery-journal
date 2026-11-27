import { getCloudflareContext } from "@opennextjs/cloudflare";

export type Entry = {
  date: string;
  body: string;
  score: number;
  media_key: string | null;
  media_type: string | null;
  updated_at: string;
};

export function getDb(): D1Database {
  return getCloudflareContext().env.DB;
}
