export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Send valid JSON with shipment rows." });
  }
  try {
    body = body && typeof body === "object" ? body : {};
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length || rows.length > 5000) {
      return res.status(400).json({ error: "Upload between 1 and 5000 shipment rows." });
    }

    const aliases = {
          "reference": [
                "reference",
                "shipmentid",
                "shipment",
                "shipmentreference",
                "orderid",
                "trackingnumber",
                "awb",
                "waybill",
                "consignmentnumber"
          ],
          "carrier": [
                "carrier",
                "shippingline",
                "shippingcompany",
                "provider",
                "transportercode",
                "freightforwarder",
                "forwarder"
          ],
          "origin": [
                "origin",
                "originport",
                "pol",
                "from",
                "originlocation",
                "pickup",
                "portofloading",
                "loadingport",
                "portofdeparture",
                "departureport",
                "shipfrom"
          ],
          "destination": [
                "destination",
                "destinationport",
                "pod",
                "to",
                "destinationlocation",
                "deliverylocation",
                "portofdischarge",
                "dischargeport",
                "portofarrival",
                "arrivalport",
                "shipto"
          ],
          "mode": [
                "mode",
                "transportmode",
                "shipmentmode",
                "transport"
          ],
          "status": [
                "status",
                "shipmentstatus",
                "deliverystatus"
          ],
          "eta": [
                "eta",
                "etadate",
                "estimatedarrival",
                "estimatedarrivaldate",
                "arrivaldate",
                "expectedarrival",
                "deliverydate",
                "expecteddelivery",
                "promiseddate"
          ],
          "cost": [
                "cost",
                "freightcost",
                "freightcharges",
                "freightcharge",
                "amount",
                "charge"
          ],
          "plannedDeparture": [
                "planneddeparture",
                "planneddeparturedate",
                "scheduleddeparture",
                "scheduleddeparturedate",
                "etd",
                "etddate",
                "estimateddeparture",
                "departuredate",
                "plannedshipdate"
          ],
          "actualDeparture": [
                "actualdeparture",
                "actualdeparturedate",
                "actualdeparturetime",
                "actualshipdate",
                "actualpickupdate",
                "actualdispatchdate",
                "departureactual",
                "atd"
          ],
          "actualDelivery": [
                "actualdelivery",
                "actualdeliverydate",
                "deliveryconfirmeddate",
                "proofofdeliverydate",
                "delivereddate",
                "poddate",
                "deliveryactual"
          ],
          "tracking": [
                "tracking",
                "trackingnumber",
                "trackingreference",
                "trackingid",
                "trackingcode",
                "carriertrackingnumber"
          ],
          "container": [
                "containernumber",
                "container",
                "containerid"
          ],
          "billOfLading": [
                "billoflading",
                "billofladingnumber",
                "blnumber",
                "bolnumber",
                "bol",
                "bl"
          ],
          "bookingReference": [
                "bookingreference",
                "bookingnumber",
                "bookingno",
                "shippingbooking"
          ],
          "awb": [
                "airwaybill",
                "airwaybillnumber",
                "airwaybillno",
                "awb"
          ],
          "consignmentNumber": [
                "consignmentnumber",
                "consignmentnote"
          ],
          "trackingUrl": [
                "trackingurl",
                "carriertrackingurl",
                "trackinglink",
                "carriertrackinglink"
          ],
          "vessel": [
                "vessel",
                "vesselname",
                "shipname"
          ],
          "service": [
                "service",
                "vesselservice",
                "voyage",
                "voyagenumber",
                "voyageno",
                "flightnumber",
                "flight"
          ],
          "exporter": [
                "exporter",
                "exportername",
                "seller",
                "shipper",
                "shippername",
                "supplier",
                "suppliername"
          ],
          "consignee": [
                "consignee",
                "consigneename",
                "buyer",
                "receiver",
                "customer",
                "customername"
          ],
          "notifyParty": [
                "notifyparty",
                "notify",
                "notifyname"
          ],
          "invoiceNumber": [
                "invoicenumber",
                "invoiceno",
                "invoice"
          ],
          "invoiceDate": [
                "invoicedate",
                "dateofinvoice"
          ],
          "goodsDescription": [
                "goodsdescription",
                "descriptionofgoods",
                "productdescription",
                "commodity",
                "product",
                "goods",
                "description",
                "itemdescription"
          ],
          "hsCode": [
                "hscode",
                "hs",
                "harmonizedcode",
                "tariffcode",
                "commoditycode"
          ],
          "quantity": [
                "quantity",
                "qty",
                "units"
          ],
          "unit": [
                "unit",
                "uom",
                "unitofmeasure"
          ],
          "unitValue": [
                "unitvalue",
                "unitprice",
                "priceperunit"
          ],
          "currency": [
                "currency",
                "currencycode"
          ],
          "totalValue": [
                "totalvalue",
                "invoiceamount",
                "totalamount",
                "amount"
          ],
          "incoterms": [
                "incoterms",
                "incoterm",
                "deliveryterms"
          ],
          "packageCount": [
                "packagecount",
                "numberofpackages",
                "noofpackages",
                "numpackages",
                "packages",
                "packagesnos",
                "pieces"
          ],
          "grossWeight": [
                "grossweight",
                "grossweightkg",
                "weight",
                "weightkg",
                "weightkgs",
                "totalweight"
          ],
          "netWeight": [
                "netweight",
                "netweightkg"
          ],
          "freightTerms": [
                "freightterms",
                "freightpaymentterms"
          ],
          "exporterAddress": ["exporteraddress","selleraddress","shipperaddress","supplieraddress"],
          "consigneeAddress": ["consigneeaddress","buyeraddress","receiveraddress","customeraddress"],
          "notifyAddress": ["notifyaddress","notifypartyaddress"],
          "poReference": ["poreference","ponumber","purchaseorder","purchaseordernumber","contractreference","orderreference"],
          "paymentTerms": ["paymentterms","termsofpayment"],
          "countryOfOrigin": ["countryoforigin","originofgoods","goodsoforigin"],
          "marksNumbers": ["marksandnumbers","marksnumbers","marks","shippingmarks"],
          "sealNumber": ["sealnumber","seal","containerseal"],
          "volume": ["volume","volumecbm","cbm","cubicmetres","cubicmeters"],
          "dangerousGoods": ["dangerousgoods","dgdeclaration","hazardousgoods","unclass"],
          "vgmWeight": ["vgm","vgmweight","verifiedgrossmass"],
          "placeOfIssue": ["placeofissue","issuedat","issueplace"],
          "signedBy": ["signedby","signatory","authorisedsignatory","authorizedsignatory"],
          "siCutoff":["sicutoff","shippinginstructioncutoff"],"vgmCutoff":["vgmcutoff"],"cargoCutoff":["cargocutoff","cycutoff","gateincutoff","closingdate"],"documentCutoff":["documentcutoff","doccutoff"],"lastFreeDay":["lastfreeday","lastfreedate"],"freeTimeDays":["freetimedays","freetime"],"exceptionOwner":["exceptionowner","owner","assignedto"],"exceptionDue":["exceptiondue","followupdue","duedate"],"nextAction":["nextaction","followupaction"],
          "trailerNumber":["trailernumber","trailerno","trailer","trailerid"],
          "proNumber":["pronumber","prono","pro","proreference"],
          "specialInstructions":["specialinstructions","handlinginstructions","handlingnotes","deliveryinstructions","instructions"]
    };
    const DATE_FIELDS=["eta","plannedDeparture","actualDeparture","actualDelivery","invoiceDate","siCutoff","vgmCutoff","cargoCutoff","documentCutoff","lastFreeDay","exceptionDue"];
    function isoDateValue(v){
     if(v==null||v==="")return "";
     if(v instanceof Date){if(isNaN(v.getTime()))return "";return v.getFullYear()+"-"+String(v.getMonth()+1).padStart(2,"0")+"-"+String(v.getDate()).padStart(2,"0")}
     if(typeof v==="number"||/^\d{5}(\.\d+)?$/.test(String(v).trim())){
      const n=Number(v);
      if(n>=20000&&n<=80000){const d=new Date(Date.UTC(1899,11,30)+Math.floor(n)*86400000);return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0")}
     }
     const x=String(v).trim();
     const valid=(y,m,d)=>{const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d?y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0"):""};
     let m=x.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/);
     if(m)return valid(+m[1],+m[2],+m[3]);
     m=x.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})(?:[T ].*)?$/);
     if(m){let y=+m[3];if(y<100)y+=2000;return valid(y,+m[2],+m[1])}
     const months={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
     m=x.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-]+([A-Za-z]{3,9})\.?[\s,\-]+(\d{4})/i);
     if(m&&months[m[2].slice(0,3).toLowerCase()])return valid(+m[3],months[m[2].slice(0,3).toLowerCase()],+m[1]);
     m=x.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i);
     if(m&&months[m[1].slice(0,3).toLowerCase()])return valid(+m[3],months[m[1].slice(0,3).toLowerCase()],+m[2]);
     const d=new Date(x);
     if(!isNaN(d.getTime())&&/[A-Za-z]/.test(x))return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
     return "";
    }
    function normaliseRowDates(r){for(const k of DATE_FIELDS){if(r[k]!=null&&r[k]!==""){const iso=isoDateValue(r[k]);if(iso)r[k]=iso}}return r}
    function displayDate(v){const iso=isoDateValue(v);if(!iso)return String(v||"");const p=iso.split("-").map(Number);return new Date(p[0],p[1]-1,p[2]).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
    function titleCaseMode(v){return String(v||"").trim().toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())}
    function canonicalStatus(raw){
      const s=String(raw||"").trim().toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ");
      if(!s||s==="not supplied"||s==="unknown"||s==="n/a")return {status:"Not supplied",stage:"unknown"};
      if(/partially delivered|part delivered|partial delivery/.test(s))return {status:"Partially delivered",stage:"active"};
      if(/customs (cleared|released|clearance complete)|cleared customs|released by customs/.test(s))return {status:"Customs cleared",stage:"active"};
      if(/not cancelled|not canceled|cancellation withdrawn|cancelled in error|canceled in error/.test(s))return {status:"In transit",stage:"active"};
      if(/\bcancel/.test(s))return {status:"Cancelled",stage:"unknown"};
      if(/customs hold|held at customs|held by customs|customs detention|detained at customs|seized by customs|customs examination/.test(s))return {status:"Customs hold",stage:"active"};
      if(/not delivered|undelivered|delivery failed|failed delivery|out for delivery|in transit|moving|departed|dispatched|shipped|on its way/.test(s))return {status:"In transit",stage:"active"};
      if(/delay|late|breach|overdue/.test(s))return {status:"Delayed",stage:"active"};
      if(/at risk|risk/.test(s))return {status:"At risk",stage:"active"};
      if(/delivered|complete|completed|pod received/.test(s))return {status:"Delivered",stage:"delivered"};
      if(/booked|pending|awaiting pickup|planned|preparing|ready/.test(s))return {status:s==="booked"?"Booked":s==="pending"?"Pending":"Planned",stage:"planning"};
      return {status:s.replace(/\b\w/g,c=>c.toUpperCase()),stage:"unknown"};
    }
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
      for (const field of Object.keys(aliases)) {
        if (field === "reference" || field === "status" || field === "mode") continue;
        out[field] = DATE_FIELDS.includes(field) ? (isoDateValue(out[field]) || String(out[field] ?? "").trim()) : String(out[field] ?? "").trim();
      }
      const canon = canonicalStatus(out.status);
      out.status = canon.status;
      out._stage = canon.stage;
      out.mode = String(out.mode || "").trim().toUpperCase();
      out.sourceRow = index + 1;
      out.issues = [];
      const key = out.reference.toLowerCase();
      out.duplicate = !!key && seen.has(key);
      if (key) seen.add(key);
      if (out.duplicate) out.issues.push("Duplicate reference");
      if (!out.reference) out.issues.push("Missing reference");
      if (!out.origin) out.issues.push("Missing origin");
      if (!out.destination) out.issues.push("Missing destination");
      if (!out.carrier) out.issues.push("Missing carrier");
      if (!out.eta) out.issues.push("Missing ETA");
      if (!out.status || out.status === "Not supplied") out.issues.push("Missing status");
      for (const k of DATE_FIELDS) { if (String(out[k] || "").trim() && !isoDateValue(out[k])) out.issues.push("Invalid " + (k === "eta" ? "arrival date" : k.replace(/([A-Z])/g, " $1").toLowerCase())); }
      
      if (out.status === "Customs hold") out.issues.push("Customs hold");
      return out;
    });
    return res.status(200).json({ rows: cleaned, count: cleaned.length });
  } catch (error) {
    console.error("SHIFT processing failed", error);
    return res.status(500).json({ error: "Shipment processing failed. Please try again." });
  }
}