# Janvi Interiors Estimate

A mobile-first app for creating interior design estimates. It works on iPhone, Android and laptop, keeps everything on the device, works without internet once installed, and produces a PDF in the same format as the Janvi sample estimate.

## What it does

1. **Home**: Start new estimate, Open existing, and a Resume card for the draft you were working on.
2. **Customer details**: name, project, house or flat number, block or address, date (with a live preview of the PDF header and file name).
3. **Property setup**: Apartment or Villa, bedroom and bathroom counts, optional spaces, custom spaces.
4. **Rooms**: reorder by dragging (the PDF follows this order), progress per room, running Section A total.
5. **Units** in each room: height and width in **feet** (decimals allowed) or **inches**, rate per sft (or fixed price, or quantity x price), live price. Sizes are stored and printed in inches.
6. **Add-ons** (Section B): switch items on or off, edit amounts, add custom items.
7. **Summary**: A, B, A+B, optional discount and GST, terms toggle.
8. **PDF**: preview, save or share (iPhone share sheet, or download), named `CustomerName_ProjectName_HouseNo.pdf`, logo, contact name and phone under the logo, and footer on every page.
9. **Scope of work**: edit each estimate's scope of work and material specifications as plain text (Summary > Edit scope of work). Home > Standard text & company details changes the starting text for new estimates and the contact name and phone printed in the PDF.
10. **Export / import** `.janvi` files as backups, **Mark as final**.

Every change is saved on the device as you go. Close the app any time and use Resume.

## Run it on your Mac

```
npm install
npm run dev          # opens http://localhost:5173
```

Test data: open `http://localhost:5173/#/open?sample=1` and use "Load sample estimates (for testing)". It loads the Suresh Garu estimate (A = 19,37,300, B = 5,86,000, A+B = 25,23,300).

## Build and publish

```
npm run build        # creates the dist/ folder (the finished app)
```

Publish with GitHub Pages (the workflow is included) or upload the `dist` folder to any static host. See **DEPLOY.md** for the steps and how to install it on an iPhone.

## Checks

```
npm test             # unit tests: calculations, file names, PDF content, import/export
npm run lint
npm run build
```

## Where things are

| Path | What |
| --- | --- |
| `src/lib/calc.ts` | All price rules (sft, units, A, B, discount, GST) |
| `src/lib/pdf.ts`, `pdfModel.ts` | PDF layout and the text that goes into it |
| `src/data/terms.ts` | The original scope, notes and payment wording (from the sample PDF) |
| `src/lib/scope.ts` | Scope text format (## heading, - bullet, line ending in : bold) |
| `src/lib/settings.ts` | Standard scope text and contact details, stored on the device |
| `src/data/defaultAddOns.ts` | The 12 default add-ons and amounts |
| `src/pages/` | One file per screen |
| `src/db.ts` | On-device storage (IndexedDB) |

## Good to know

- Data lives only in the browser on that device. Clearing website data removes it, and Safari can clear data of websites that are not installed to the Home Screen. Install the app and export `.janvi` backups for important estimates.
- The PDF uses standard Latin fonts. Names typed in other scripts (for example Telugu) will not print correctly in the PDF.
- A later version can add login and cloud sync; nothing in the data model prevents it.
