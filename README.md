# SHIFT

**Keep the world moving.**

SHIFT turns a messy shipment spreadsheet into a clean register you can actually work from. Upload the file you already have, and SHIFT standardises the columns, flags what needs attention, and gives you a clean CSV back.

## Why I built this

I work in logistics — shipping and receiving, customs documentation, freight paperwork. The same problem kept showing up: shipment information spread across spreadsheets and email threads, with every carrier and warehouse naming the same fields differently. One file says `AWB`, another says `Shipment ID`. One says `POL`, another says `Origin Port`. Before you can plan anything, you spend your time cleaning the data by hand.

SHIFT is my attempt to remove that first, tedious step.

## What it does today

- **Upload a shipment spreadsheet** — Excel (`.xlsx`, `.xls`) or CSV.
- **Understands messy headers** — common aliases like `AWB`, `Waybill`, `Shipping Line`, `POL`, `POD`, `Estimated Arrival` and `Freight Charges` are mapped to standard fields: reference, carrier, origin, destination, mode, status, ETA and cost.
- **Cleans the register** — references and statuses are standardised (for example `SHP 1048` becomes `SHP1048`, and `Moving` / `Late` become `In transit` / `Delayed`).
- **Flags problems** — missing references, carriers, routes, ETAs or statuses, and duplicate references, are collected under a "Needs review" tab. Your original data stays available in its own tab.
- **Summary at a glance** — total shipments, how many are ready to use, how many need review, and how many transport modes are in the file.
- **Download a clean CSV** of the standardised register.
- **Check what's happening around a route** — search recent public reporting for a port, city or trade lane in your register. Results are research leads, not proof that a particular shipment is affected.
- **Try sample data** — no spreadsheet handy? The "Try sample data" button loads a small sample register so you can see how it works.

There is also [`examples/sample-shipments.csv`](examples/sample-shipments.csv) in this repo: a deliberately messy file with carrier-style headers, a duplicate reference and a row with missing fields. Upload it to see the cleaning and flagging in action.

## How your data is handled

Your spreadsheet is read in your browser. Its rows are then sent to a processing endpoint to organise them; if that endpoint is unavailable, SHIFT cleans them locally in your browser instead, so the demo still works. This is a demo, not an account product: there is no saved register, and closing the page clears what you see.

## Run it locally

The site lives in `src/`, so serve that folder:

```bash
git clone https://github.com/faranfizz/Shift.git
cd Shift
python3 -m http.server 8000 --directory src
```

Then open <http://localhost:8000> in your browser.

Note: the `/api/process` rewrite in `src/vercel.json` only applies when deployed on Vercel. Running locally, that endpoint won't answer, and SHIFT will fall back to cleaning your spreadsheet in the browser — which is exactly the fallback working as intended.

## Tech

- Vanilla HTML, CSS and JavaScript — one file, no build step (`src/index.html`)
- [SheetJS](https://sheetjs.com/) via CDN for reading Excel files in the browser
- [GDELT](https://www.gdeltproject.org/) API for recent public reporting search
- Deployed as a static site (Vercel), with a rewrite for the processing endpoint

## Project status

SHIFT is an MVP / working concept. The spreadsheet cleanup, register, flagging, export and public-reporting search above are real and usable. It is not a finished SaaS product yet: there are no user accounts and no saved data.

## Roadmap (not built yet)

These are planned, and are **not** in the current version:

- User accounts and saved shipment registers
- Editable templates for common shipping documents (invoices, packing lists and similar paperwork), with shipment details carried across
- Planning views for approaching deliveries and workload ahead
- Plain-language summaries of how route disruptions might affect specific shipments

## About

Built by Farhan Shamsudeen, drawing on hands-on logistics experience in shipping and receiving and customs documentation.
