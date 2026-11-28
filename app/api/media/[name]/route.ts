import { getAccessEmail } from "@/lib/access";
import { getMedia } from "@/lib/media";

const NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{1,8}$/;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await getAccessEmail()))
    return new Response("Unauthorized", { status: 401 });
  const { name } = await params;
  if (!NAME.test(name)) return new Response("Not found", { status: 404 });

  // R2 parses the Range header itself; obj.range is set only when it applied.
  const obj = await getMedia().get(`media/${name}`, {
    range: request.headers,
  });
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
    ETag: obj.httpEtag,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  });
  const r = obj.range as { offset?: number; length?: number } | undefined;
  if (r && request.headers.has("range")) {
    const offset = r.offset ?? 0;
    const length = r.length ?? obj.size - offset;
    headers.set("Content-Length", String(length));
    headers.set(
      "Content-Range",
      `bytes ${offset}-${offset + length - 1}/${obj.size}`,
    );
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(obj.size));
  return new Response(obj.body, { headers });
}
