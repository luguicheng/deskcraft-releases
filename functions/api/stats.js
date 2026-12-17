export async function onRequestGet() {
  const upstream = await fetch(
    "https://api.github.com/repos/luguicheng/deskcraft-releases/releases?per_page=30",
    {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "DeskCraft-Pages-Stats/1.0",
      },
      cf: { cacheTtl: 60, cacheEverything: true },
    }
  );
  if (!upstream.ok) {
    return new Response(
      JSON.stringify({ error: `GitHub API HTTP ${upstream.status}` }),
      {
        status: upstream.status,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }
    );
  }
  const rawReleases = await upstream.json();
  return new Response(JSON.stringify(rawReleases), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
