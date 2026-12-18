import { getCloudflareContext } from "@opennextjs/cloudflare";

export type Media = {
	media_key: string;
	media_type: string;
	caption: string;
};

export type Entry = {
	date: string;
	body: string;
	score: number;
	updated_at: string;
	media: Media[];
};

export function getDb(): D1Database {
	return getCloudflareContext().env.DB;
}
