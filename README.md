# SHIFT

**What needs attention first, in plain words.**

Live prototype: https://shiftconcept.vercel.app

Working prototype with fictional sample data. No live carrier tracking or user accounts yet.

SHIFT turns a messy shipment spreadsheet into an operations workspace. Upload the file you already have, Excel or CSV, with whatever column names your carrier or warehouse used, and SHIFT standardises it into a shipment register, separates planning from shipments already moving, flags what needs attention, and gives you views for planning, tracking details, documents, route updates and the data itself.

## Why I built this

I work in logistics, shipping and receiving, customs documentation, freight paperwork. The same problem kept showing up: shipment information spread across spreadsheets and email threads, with every carrier and warehouse naming the same fields differently. One file says `POL`, another says `Origin Port`. One says `AWB`, another says `Air Waybill`. Before you can plan anything, you spend your time cleaning the data by hand and chasing statuses across files.

SHIFT is my attempt to remove that first, tedious step and put the whole operation on one screen.

## What it does today

- **Import a shipment spreadsheet**: Excel (`.xlsx`, `.xls`) or CSV, up to 5,000 rows. Messy headers are recognised through aliases: `Shipment ID`, `Shipping Line`, `POL`, `POD`, `Estimated Arrival`, `Freight Charges`, `Container Number`, `Bill of Lading`, `Air Waybill`, `Consignment Number` and more, including planned/actual departure and delivery dates, vessel and service, and commercial fields (exporter, consignee, goods, quantity, values, Incoterms, invoice details).
- **Clean register with validation**: references and statuses are standardised (for example `SHP 1048` becomes `SHP1048`, `Moving` becomes `In transit`). Missing references, routes, carriers, ETAs and statuses, plus duplicate references, are flagged under "Needs attention". Your original uploaded values stay available in the Data view, every cleaned field can be edited by hand there, and the full register can be exported as CSV.
- **Operations workspace**: shipments are separated by lifecycle stage using the supplied status and dates: **Planning** (before departure, with departure schedule and readiness review), **Tracking** (confirmed dispatched or in transit), delivered, and needs-attention. The overview opens with a plain-language summary of the whole picture, arrivals by week, with the share needing attention in orange, a Needs your attention list with fix links, then Upcoming, In transit and Delivered as quiet lists.
- **Tracking details**: SHIFT recognises the identifier each mode needs (container / Bill of Lading / booking reference for ocean, AWB for air, consignment number for road) and shows how many shipments have one. Carrier updates are **not** connected yet. Carrier links open the carrier site with the identifier filled in.
- **Shipment records**: open any shipment for a detail page with movement dates, parties and cargo, editable fields, and a shipment history where you can record events (pickup confirmed, documents received, and so on). Edits are saved in your browser's local register.
- **Documents**: six drafts, commercial invoice, packing list, Bill of Lading draft, shipping instructions, arrival notice and delivery order, are shown as a document sheet filled from the shipment record, each with its own fields. Anything missing is marked `[MISSING]` and listed. Drafts export as PDF or DOCX, or print. They are working drafts, not carrier-issued or legally validated documents. You can also upload your own DOCX, XLSX, CSV, TXT, HTML or PDF template. SHIFT detects blanks and labels generically, placeholders like [Consignee] or {{consignee}}, label lines like Consignee: ____, table headers, PDF form fields, and printable PDF forms with printed labels and blank spaces. Each label is matched to shipment data by name and shown as an editable box with the value filled in. Unknown labels sit under Please fill the missing info for you to type into. The original page preview shows values in place, and Download PDF, Download DOCX and Print sit under it. Templates are saved in your browser only.
- **Route updates**: search recent public reporting (Google News) and current port-area weather (Open-Meteo) for a port, city, route or carrier, with topic shortcuts for ports, routes, carriers, trade, strikes and weather. Reports are research leads, not confirmed events for your shipments, and they never change a shipment's status or ETA automatically.

## Try it

- Click **Try sample data** on the landing page to load a small built-in register and explore the workspace without a file.
- Or upload [`examples/sample-shipments.csv`](examples/sample-shipments.csv), it uses real-world headers such as `Shipment ID`, `Port of Loading` and `ETA Date`, with a delayed and an at risk shipment so you can see the attention list work.

## How your data is handled

Uploaded rows are sent to SHIFT's processing endpoint (`/api/process`) to organise the register. That endpoint only transforms the rows and returns them, it does not store them in a database. Your register, edits and recorded events are saved in your browser (local/session storage) so the workspace and shipment pages can reopen them. Route update searches send only your search term or place name to the news/weather sources. There are no accounts yet, so nothing is tied to an identity.

## Run it locally

The site is plain HTML/CSS/JavaScript with two small serverless API routes, deployed on Vercel from the repository root, that is the only copy of the site. The pages are `index.html` (landing and upload), `workspace.html` (operations workspace) and `shipment.html` (individual shipment record), and the API routes are in `api/`. In Vercel project settings, Root Directory must be the repository root (`./`).

```bash
git clone https://github.com/faranfizz/Shift.git
cd Shift
python3 -m http.server 8001
```

Then open http://localhost:8001. Note that a plain static server can't run the `/api` routes: uploads automatically fall back to cleaning in your browser, so import, the workspace, shipment records and documents all work locally; only the route updates news and weather search needs the deployed API (or `vercel dev`).

## Tech

- Vanilla HTML, CSS and JavaScript, no framework, no build step
- [SheetJS](https://sheetjs.com/) via CDN for reading Excel files in the browser
- Vercel serverless functions (`api/process.js`, `api/intelligence.js`) for row processing, Google News RSS and Open-Meteo weather
- Browser local/session storage for the register, edits and shipment events

## Real versus demo

Real: spreadsheet import and cleanup, calm overview and attention list, planning with cutoffs and readiness, milestone timelines, last free day warnings, tracking identifiers with carrier tracking links, shipment records, editable data, six document drafts with document status and PDF and DOCX export, your own template autofill for DOCX, XLSX, CSV, TXT, HTML and PDF, including printable PDF forms, exception owner and follow up dates, and route updates from public news and weather.

Demo: fictional sample shipments, companies and values. No live carrier tracking, no user accounts, no shared registers, no customs filing and no carrier issued documents. Data lives in one browser. Documents are working drafts to check before use.


## Project status

SHIFT is a working prototype / concept, built solo. Sample shipments, companies, routes and values are fictional. The import → workspace → shipment record → document draft flow works end to end, but there are no user accounts, no shared/multi-user registers, and no live carrier tracking yet. Carrier links open the carrier site with the identifier filled in.

## Roadmap (not built yet)

- Carrier tracking events matched to container / AWB / consignment identifiers
- User accounts and saved, shareable registers
- Richer document templates
