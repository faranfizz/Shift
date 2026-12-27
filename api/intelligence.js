export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  const type = String(req.query?.type || "news");
  try {
    if (type === "weather") {
      const place = String(req.query?.place || "").trim();
      if (!place) return res.status(400).json({ error: "Enter a port, city or coastal location." });
      const places = place.split(/\s+(?:to|→)\s+/i).map(x => x.trim()).filter(Boolean).slice(0, 2);
      const locations = await Promise.all(places.map(async name => {
        const geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) + "&count=1&language=en&format=json";
        const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(10000) });
        if (!geoRes.ok) throw new Error("Weather location lookup failed.");
        let found = (await geoRes.json()).results || [];
        let fallbackName = "";
        const portAliases = { "nhava sheva": "Navi Mumbai", "port of nhava sheva": "Navi Mumbai", "jnpt": "Navi Mumbai", "jawaharlal nehru port": "Navi Mumbai", "port of antwerp": "Antwerp", "port of rotterdam": "Rotterdam", "port of hamburg": "Hamburg", "port of singapore": "Singapore", "port of los angeles": "Los Angeles" };
        if (!found.length && portAliases[name.toLowerCase()]) {
          fallbackName = portAliases[name.toLowerCase()];
          const fallbackRes = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(fallbackName) + "&count=1&language=en&format=json", { signal: AbortSignal.timeout(10000) });
          if (fallbackRes.ok) found = (await fallbackRes.json()).results || [];
        }
        if (!found.length) return { name, missing: true };
        const p = found[0];
        const forecastUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + p.latitude + "&longitude=" + p.longitude + "&current=temperature_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code&hourly=precipitation_probability,wind_gusts_10m&forecast_days=2&timezone=auto";
        const forecastRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(10000) });
        if (!forecastRes.ok) throw new Error("Weather forecast unavailable.");
        const data = await forecastRes.json(), hourly = data.hourly || {};
        const peakGust = Math.max(...(hourly.wind_gusts_10m || []).slice(0, 24).filter(Number.isFinite), 0);
        const peakRain = Math.max(...(hourly.precipitation_probability || []).slice(0, 24).filter(Number.isFinite), 0);
        return { requested: name, name: p.name + (p.country ? ", " + p.country : ""), fallback: !!fallbackName, current: data.current || {}, units: data.current_units || {}, peakGust, peakRain, source: "Open-Meteo" };
      }));
      return res.status(200).json({ locations, source: "Open-Meteo" });
    }
    const q = String(req.query?.q || "").trim();
    if (!q) return res.status(400).json({ error: "Enter a search term." });
    const rssUrl = "https://news.google.com/rss/search?q=" + encodeURIComponent(q + " when:30d") + "&hl=en-US&gl=US&ceid=US:en";
    const upstream = await fetch(rssUrl, { headers: { Accept: "application/rss+xml, application/xml, text/xml" }, signal: AbortSignal.timeout(10000) });
    if (!upstream.ok) throw new Error("News source returned " + upstream.status);
    const xml = await upstream.text();
    const decode = value => String(value || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
    const tag = (block, name) => {
      const lower = block.toLowerCase(), open = "<" + name.toLowerCase(), close = "</" + name.toLowerCase() + ">";
      const start = lower.indexOf(open);
      if (start < 0) return "";
      const contentStart = block.indexOf(">", start) + 1, contentEnd = lower.indexOf(close, contentStart);
      return contentEnd < 0 ? "" : decode(block.slice(contentStart, contentEnd).trim());
    };
    const articles = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(match => {
      const block = match[1], link = tag(block, "link"), title = tag(block, "title"), published = tag(block, "pubDate"), source = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      let domain = source ? decode(source[1].trim()) : "";
      if (!domain) { try { domain = new URL(link).hostname.replace(/^www\./, ""); } catch {} }
      return { title, url: link, domain, seendate: published };
    }).filter(item => item.title && /^https:\/\//i.test(item.url)).slice(0, 12);
    return res.status(200).json({ articles, source: "Google News RSS", count: articles.length });
  } catch (error) {
    console.error("SHIFT route updates source error", error);
    return res.status(502).json({ error: "Route updates are temporarily unavailable." });
  }
}