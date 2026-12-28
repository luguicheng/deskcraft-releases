export async function onRequestGet(context) {
  const parts = context.params.path;
  if (!Array.isArray(parts) || parts.length < 2) {
    return new Response("Not Found", { status: 404 });
  }
  const [tag, ...rest] = parts;
  const fileName = rest.join("/");
  if (!tag || !fileName || fileName.includes("..")) {
    return new Response("Bad Request", { status: 400 });
  }

  const upstreamUrl = `https://github.com/luguicheng/deskcraft-releases/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(fileName)}`;
  const upstream = await fetch(upstreamUrl, { redirect: "follow" });
  if (!upstream.ok) {
    return new Response(`Upstream error: ${upstream.status}`, { status: upstream.status });
  }

  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("Content-Type") || "application/octet-stream");
  const len = upstream.headers.get("Content-Length");
  if (len) headers.set("Content-Length", len);
  headers.set("Content-Disposition", `attachment; filename="${fileName.replace(/"/g, "")}"`);
  headers.set("Cache-Control", "public, max-age=86400");

  return new Response(upstream.body, {
    status: 200,
    headers,
  });
}
