import { getAccessEmail } from "@/lib/access";
import { getMedia, MAX_MEDIA_BYTES, MEDIA_EXT } from "@/lib/media";
import { isSameOrigin } from "@/lib/validation";

const err = (error: string, status: number) =>
	Response.json({ error }, { status });

export async function POST(request: Request) {
	if (!isSameOrigin(request.headers.get("origin"), request.url))
		return err("Forbidden", 403);
	if (!(await getAccessEmail())) return err("Unauthorized", 401);
	// Cheap reject before buffering the body (multipart overhead is small).
	const len = Number(request.headers.get("content-length"));
	if (len > MAX_MEDIA_BYTES + 64 * 1024) return err("File too large", 413);

	let file: unknown;
	try {
		file = (await request.formData()).get("file");
	} catch {
		return err("Expected multipart/form-data", 400);
	}
	if (!(file instanceof File)) return err("Missing file field", 400);
	const ext = MEDIA_EXT[file.type];
	if (!ext) return err("Unsupported file type", 415);
	if (file.size === 0) return err("Empty file", 400);
	if (file.size > MAX_MEDIA_BYTES) return err("File too large", 413);

	const key = `media/${crypto.randomUUID()}.${ext}`;
	await getMedia().put(key, await file.arrayBuffer(), {
		httpMetadata: { contentType: file.type },
	});
	return Response.json({ key, type: file.type });
}
