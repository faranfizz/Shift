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
        const found = (await geoRes.json()).results || [];
        if (!found.length) return { name, missing: true };
        const p = found[0];
        const forecastUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + p.latitude + "&longitude=" + p.longitude + "&current=temperature_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code&hourly=precipitation_probability,wind_gusts_10m&forecast_days=2&timezone=auto";
        const forecastRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(10000) });
        if (!forecastRes.ok) throw new Error("Weather forecast unavailable.");
        const data = await forecastRes.json(), hourly = data.hourly || {};
        const peakGust = Math.max(...(hourly.wind_gusts_10m || []).slice(0, 24).filter(Number.isFinite), 0);
        const peakRain = Math.max(...(hourly.precipitation_probability || []).slice(0, 24).filter(Number.isFinite), 0);
        return {
          name: p.name + (p.country ? ", " + p.country : ""),
          current: data.current || {},
          units: data.current_units || {},
          peakGust,
          peakRain,
          source: "Open-Meteo"
        };
      }));
      return res.status(200).json({ locations, source: "Open-Meteo" });
    }
    const q = String(req.query?.q || "").trim();
    if (!q) return res.status(400).json({ error: "Enter a search term." });
    const url = "https://api.gdeltproject.org/api/v2/doc/doc?query=" + encodeURIComponent(q) + "&mode=ArtList&maxrecords=12&format=json&sort=DateDesc";
    const upstream = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
    if (!upstream.ok) throw new Error("External reporting source returned " + upstream.status);
    const data = await upstream.json();
    const articles = (Array.isArray(data.articles) ? data.articles : []).map(a => ({
      title: String(a.title || "Untitled report"),
      url: String(a.url || ""),
      domain: String(a.domain || ""),
      seendate: String(a.seendate || "")
    })).filter(a => a.url);
    return res.status(200).json({ articles, source: "GDELT", count: articles.length });
  } catch (error) {
    console.error("SHIFT intelligence source error", error);
    return res.status(502).json({ error: "External intelligence source is temporarily unavailable." });
  }
}