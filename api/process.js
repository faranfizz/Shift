export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length || rows.length > 5000) {
      return res.status(400).json({ error: "Upload between 1 and 5000 shipment rows." });
    }

    const aliases = {
      reference: ["reference", "shipmentid", "shipment", "shipmentreference", "orderid"],
      carrier: ["carrier", "shippingline", "shippingcompany", "provider", "transportercode"],
      origin: ["origin", "originport", "pol", "from", "originlocation", "pickup"],
      destination: ["destination", "destinationport", "pod", "to", "destinationlocation", "deliverylocation"],
      mode: ["mode", "transportmode", "shipmentmode", "transport"],
      status: ["status", "shipmentstatus", "deliverystatus"],
      eta: ["eta", "estimatedarrival", "deliverydate", "expecteddelivery", "promiseddate"],
      cost: ["cost", "freightcost", "amount", "charge", "freightcharges"],
      plannedDeparture: ["planneddeparture", "plannedshipdate", "scheduleddeparture", "etd", "departuredate"],
      actualDeparture: ["actualdeparture", "actualshipdate", "departureactual", "atd"],
      actualDelivery: ["actualdelivery", "deliveryactual", "delivereddate", "poddate"],
      tracking: ["tracking", "trackingnumber", "trackingreference", "trackingid", "trackingcode", "carriertrackingnumber"],
      container: ["container", "containernumber", "containerid"],
      billOfLading: ["billoflading", "billofladingnumber", "blnumber", "bolnumber"],
      bookingReference: ["bookingreference", "bookingnumber", "bookingno", "shippingbooking"],
      awb: ["airwaybill", "airwaybillnumber", "airwaybillno", "awb"],
      consignmentNumber: ["consignmentnumber", "consignmentnote", "pronumber", "pro"],
      trackingUrl: ["trackingurl", "carriertrackingurl", "trackinglink", "carriertrackinglink"],
      vessel: ["vessel", "vesselname"],
      service: ["service", "voyage", "voyagenumber", "flightnumber"]
    };
    const norm = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const seen = new Set();
    const cleaned = rows.map((row, index) => {
      const source = row && typeof row === "object" ? row : {};
      const out = {};
      for (const [field, names] of Object.entries(aliases)) {
        const key = Object.keys(source).find(k => names.includes(norm(k)));
        out[field] = key ? source[key] : "";
      }
      out.reference = String(out.reference || "").trim().replace(/\s+/g, " ").replace(/^(SHP)[\s_#-]*/i, "$1");
      for (const field of ["carrier", "origin", "destination", "eta", "cost", "plannedDeparture", "actualDeparture", "actualDelivery", "tracking", "container", "billOfLading", "bookingReference", "awb", "consignmentNumber", "trackingUrl", "vessel", "service"]) {
        out[field] = String(out[field] ?? "").trim();
      }
      out.status = String(out.status || "").trim();
      out.mode = String(out.mode || "").trim().toUpperCase();
      out.sourceRow = index + 1;
      out.issues = [];
      const key = out.reference.toLowerCase();
      out.duplicate = !!key && seen.has(key);
      if (key) seen.add(key);
      if (out.duplicate) out.issues.push("Duplicate shipment reference");
      if (!out.reference) out.issues.push("Missing shipment reference");
      if (!out.origin) out.issues.push("Missing origin");
      if (!out.destination) out.issues.push("Missing destination");
      if (!out.status) out.issues.push("Missing shipment status");
      return out;
    });
    return res.status(200).json({ rows: cleaned, count: cleaned.length });
  } catch (error) {
    console.error("SHIFT processing failed", error);
    return res.status(500).json({ error: "Shipment processing failed. Please try again." });
  }
}