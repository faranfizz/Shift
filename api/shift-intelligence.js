export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return res.status(403).json({ error: "Cross-origin requests are not allowed." });
    } catch {
      return res.status(403).json({ error: "Invalid request origin." });
    }
  }

  const ip = String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  const now = Date.now();
  const rateMap = globalThis.__shiftIntelligenceRate || (globalThis.__shiftIntelligenceRate = new Map());
  const recent = (rateMap.get(ip) || []).filter(time => now - time < 10 * 60 * 1000);
  if (recent.length >= 6) return res.status(429).json({ error: "SHIFT Intelligence has reached its short-term analysis limit. Try again in a few minutes." });
  recent.push(now);
  rateMap.set(ip, recent);

  const token = req.headers["x-vercel-oidc-token"];
  if (!token) return res.status(503).json({ error: "AI Gateway authentication is not available for this deployment." });

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length || rows.length > 5000) {
      return res.status(400).json({ error: "Send between 1 and 5000 shipment records." });
    }

    const compactRows = rows.map((row, index) => ({
      sourceRow: row.sourceRow || index + 1,
      reference: row.reference || "",
      status: row.status || "",
      stage: row.stage || row.lifecycleStage || "",
      origin: row.origin || "",
      destination: row.destination || "",
      carrier: row.carrier || "",
      mode: row.mode || "",
      plannedDeparture: row.plannedDeparture || "",
      actualDeparture: row.actualDeparture || "",
      eta: row.eta || "",
      promisedDeliveryDate: row.promisedDeliveryDate || "",
      actualDelivery: row.actualDelivery || "",
      bookingReference: row.bookingReference || "",
      trackingReference: row.tracking || row.container || row.billOfLading || row.awb || row.consignmentNumber || "",
      documentStatus: row.documentStatus || "",
      documentIssue: row.documentIssue || "",
      documentReference: row.documentReference || "",
      goods: row.goodsDescription || "",
      exporter: row.exporter || "",
      consignee: row.consignee || "",
      dispatchEmailReference: row.dispatchEmailReference || "",
      dispatchEmailSubject: row.dispatchEmailSubject || "",
      dispatchEmailNote: String(row.dispatchEmailNote || "").slice(0, 1200),
      sourceIssues: Array.isArray(row.issues) ? row.issues : [],
      duplicate: !!row.duplicate
    }));

    const system = [
      "You are SHIFT Intelligence, an operations analyst for a logistics workspace.",
      "Interpret the uploaded shipment register together with the dispatch notes/email content supplied in each record. Connect related facts across records when the evidence supports it.",
      "Do not produce a generic dashboard summary or merely restate status labels. Explain what is happening, why it matters operationally, which shipment(s) are affected, and the next concrete action.",
      "Never invent carrier events, email contents, causes, dates, document discrepancies, commitments, or external facts. If a status says Delayed but no reason is supplied, explicitly say that the cause is not present in the provided sources and recommend the exact information to request.",
      "Treat dispatchEmailNote as supplied email/note content. If its reference starts with DEMO or its content says SIMULATED, label it as simulated evidence. Never present simulated evidence as a real carrier message.",
      "Distinguish confirmed facts from reasonable inferences and missing information. Use confidence values: confirmed, inferred, or unconfirmed.",
      "For document problems, name the exact document and discrepancy when present, then state the correction and who needs to receive it.",
      "For delays and at-risk shipments, connect the latest supplied event to the route, carrier, ETA and promised delivery date. Recommend a carrier milestone, connection, terminal or revised ETA follow-up only when relevant to the evidence.",
      "For upcoming shipments, assess readiness from the actual supplied booking, route, dates, cargo, parties and document fields. Return the exact missing or conflicting details; do not mark a shipment ready merely because it has a planned status.",
      "Find cross-shipment patterns such as multiple shipments affected by the same carrier, route, port, terminal, document problem or dispatch update. Only connect records when the supplied evidence supports the relationship.",
      "For every reference, set issueKey to one of: delay, risk, document, deadline, tracking, planning, reference, origin, destination, carrier, eta, status, duplicate, review. Return one upcomingReadiness entry for every planning-stage shipment. Return valid JSON only, matching this schema: {briefing:string, recommendedAction:{text:string, references:[{reference:string,sourceRow:number,issueKey:string}]}, priorityIssues:[{title:string,category:string,explanation:string,evidence:string,source:string,confidence:string,urgency:string,action:string,references:[{reference:string,sourceRow:number,issueKey:string}]}], upcomingReadiness:[{reference:string,sourceRow:number,state:string,explanation:string,missingFields:string[],evidence:string,source:string,action:string}], visibilityGaps:[{title:string,explanation:string,references:[{reference:string,sourceRow:number,issueKey:string}],source:string}]}.",
      "Write briefing as one detailed, natural-language editorial paragraph of 6–10 sentences, similar to a polished professional shipment operations briefing. It must describe the overall state of the entire uploaded register, not only the attention list: cover all material in-transit developments, the upcoming/planned shipments and their actual readiness, relevant delivered milestones, and missing ETA/tracking/document information that limits visibility. Explain specific causes, operational consequences, ETA confidence and cross-shipment patterns only where the supplied evidence supports them. Name every shipment reference associated with a material issue or preparation requirement naturally in the prose; group unaffected shipments by route, date or carrier where useful so the reader understands the wider operating picture. If the register contains many material developments, make the paragraph longer rather than silently omitting them. Explicitly identify simulated dispatch emails as simulated evidence, never as real carrier updates. Do not use headings, bullet points, numbered points, tables, labels, separate recommended-next-step copy, or generic advice. Do not merely list statuses or repeat dashboard counts. Do not invent facts; state when a cause or confirmation is absent. Keep structured priorityIssues, upcomingReadiness and visibilityGaps accurate for the workspace logic."
    ].join(" ");

    const user = {
      task: "Analyse this complete shipment register and its supplied dispatch updates. Produce a specific operational briefing, prioritized issues with evidence and actions, upcoming readiness checks, and visibility gaps.",
      analysisDate: new Date().toISOString().slice(0, 10),
      rows: compactRows
    };

    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        temperature: 0.2,
        max_completion_tokens: 4200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(user) }
        ]
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(502).json({
        error: "SHIFT Intelligence could not complete the analysis.",
        detail: payload.error?.message || payload.message || ("AI Gateway returned " + response.status)
      });
    }

    const raw = payload.choices?.[0]?.message?.content;
    if (!raw) return res.status(502).json({ error: "The AI response did not contain an analysis." });

    let analysis;
    try {
      analysis = JSON.parse(raw);
    } catch {
      return res.status(502).json({ error: "The AI response was not valid structured data." });
    }

    const rowByRef = new Map(rows.map((row, index) => [String(row.reference || "") + "::" + String(row.sourceRow || index + 1), row]));
    const resolveReferences = (value, contextTitle = "") => (Array.isArray(value) ? value : []).map(item => {
      if (!item || !item.reference) return null;
      const reference = String(item.reference);
      const exact = item.sourceRow ? rowByRef.get(reference + "::" + String(item.sourceRow)) : null;
      const matches = item.sourceRow ? (exact ? [exact] : []) : rows.filter(row => String(row.reference || "") === reference);
      if (!matches.length) return null;
      const row = matches[0];
      const requestedKey = String(item.issueKey || "").toLowerCase();
      const allowedKeys = new Set(["delay","risk","document","deadline","tracking","planning","reference","origin","destination","carrier","eta","status","duplicate","review"]);
      const issueContext = String(item.title || contextTitle || "");
      const inferredKey = /document|customs|invoice|packing list|bill of lading/i.test(issueContext) ? "document" : /deadline|promised delivery|commitment/i.test(issueContext) ? "deadline" : /delay|connection|transshipment|arrival|terminal|congestion|port window/i.test(issueContext) ? "delay" : /risk/i.test(issueContext) ? "risk" : "review";
      return { reference, sourceRow: Number(row.sourceRow || rows.indexOf(row) + 1), issueKey: allowedKeys.has(requestedKey) ? requestedKey : inferredKey };
    }).filter(Boolean);
    const priorityIssues = (Array.isArray(analysis.priorityIssues) ? analysis.priorityIssues : []).slice(0, 16).map(item => ({
      ...item,
      references: resolveReferences(item.references, item.title)
    })).filter(item => item.references.length);
    const upcomingReadiness = (Array.isArray(analysis.upcomingReadiness) ? analysis.upcomingReadiness : []).slice(0, 60).map(item => {
      const match = rows.find(row => String(row.reference || "") === String(item.reference || "") && (!item.sourceRow || String(row.sourceRow || "") === String(item.sourceRow)));
      return match ? { ...item, reference: String(match.reference), sourceRow: Number(match.sourceRow || rows.indexOf(match) + 1), missingFields: Array.isArray(item.missingFields) ? item.missingFields.slice(0, 12).map(String) : [] } : null;
    }).filter(Boolean);
    const visibilityGaps = (Array.isArray(analysis.visibilityGaps) ? analysis.visibilityGaps : []).slice(0, 12).map(item => ({
      ...item,
      references: resolveReferences(item.references, item.title)
    })).filter(item => item.references.length);
    const recommendedAction = analysis.recommendedAction && typeof analysis.recommendedAction === "object" ? {
      text: String(analysis.recommendedAction.text || ""),
      references: resolveReferences(analysis.recommendedAction.references)
    } : { text: "", references: [] };

    return res.status(200).json({
      briefing: String(analysis.briefing || ""),
      recommendedAction,
      priorityIssues,
      upcomingReadiness,
      visibilityGaps,
      analysedRows: rows.length,
      model: "openai/gpt-6-astra"
    });
  } catch (error) {
    return res.status(500).json({ error: "SHIFT Intelligence analysis failed.", detail: String(error?.message || error) });
  }
}
