// Browser-compatible OpenSearch JSON suggestions for ordinary searches.
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const query = typeof req.query.q === "string" ? req.query.q : "";
  const empty = [query, []];

  // Leave bang searches alone: Google suggestions could change their destination.
  if (!query.trim() || query.length > 512 || /!\S*/.test(query)) {
    return res.status(200).json(empty);
  }

  try {
    const url = new URL("https://suggestqueries.google.com/complete/search");
    url.search = new URLSearchParams({
      client: "firefox",
      q: query,
      ie: "utf-8",
      oe: "utf-8",
    }).toString();
    const upstream = await fetch(url, { signal: AbortSignal.timeout(2000) });
    if (!upstream.ok) return res.status(200).json(empty);
    const data = await upstream.json();
    const suggestions = Array.isArray(data?.[1])
      ? data[1].filter((item) => typeof item === "string")
      : [];
    return res.status(200).json([query, suggestions]);
  } catch {
    // Suggestions are optional; an upstream failure must not break searches.
    return res.status(200).json(empty);
  }
}
