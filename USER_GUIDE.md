# Quick guide for the admin

**Start:** Home > Start new estimate.

1. Enter customer name, project name and house number. Tap Next.
2. Choose Apartment or Villa. Set bedrooms and bathrooms, switch spaces on or off, add custom spaces if needed. Tap Continue to rooms.
3. Tap a room. Add units: name, height and width, rate per sft. Choose **Feet** (decimals are fine, for example 8.25) or **Inches** under "Measure in". The price shows as you type. Choose Fixed price or Qty x price for items that are not measured. Tap **Done with this room** when finished.
4. Drag the dots on the left of a room to change the order. The PDF follows this order.
5. Continue to add-ons: switch on the extras that apply and edit their amounts.
6. Summary: add a discount or GST if needed, choose whether to include the terms pages, change the scope of work for this client with **Edit scope of work** if needed, then **Preview PDF** or **Save / share PDF**.
7. **Mark as final** when the estimate is agreed. You can still edit it later after a confirmation.

**Come back later:** Home shows a Resume card for the draft you were on. Open existing lists everything on this device. Swipe a row left for Open, Edit details and Delete.

**Back up:** Summary > Export .janvi file. Import it again from Open existing > Files and iCloud.

**Scope of work text:** in the editor just type. `## text` makes a heading, `- text` a bullet, a line ending in `:` prints bold, a blank line adds space. The Heading and Bullet buttons add these for the line you are on. Reset puts the standard text back.

**Standard text and contact details:** on Home, use "Standard text & company details". Scope of work changes the starting text for new estimates only (old estimates keep their own copy). Contact details changes the name and phone printed under the logo on every PDF page.

## Commercial estimates

On the first screen (Customer details) choose **Apartment**, **Villa** or **Commercial**. Commercial uses Shop/office no and Building/address in the PDF header (no "flat no"), office spaces (Reception, MD room, Cabins, Conference hall, Workstations, Pantry, Washrooms, Pooja, Store, Showroom), its own quick-pick units, its own additional works list, and a commercial scope text (laminate finish, 12 mm ply panelling, "furniture not included" note). You can still change the type later on the Property setup screen; the space list restarts from the new type's defaults.

## Business profile (logo, colours, contact)

Home > Settings > Business profile, logo & colours. Change the logo (upload one or create one from your name), colours, business name, contact, standard scope of work, default add-ons, and share or import a setup file. See NEW_DESIGNER_SETUP.md for onboarding another designer.

## Module 2: Projects & Finance

1. **Track estimates:** on the Summary screen set the customer status (Draft, Sent, Negotiating, Finalised, Lost). Open existing shows status filters, open value and win rate.
2. **Finalise:** when the customer confirms, tap "Customer confirmed: finalise". A project is created from the quote (GST is left out of project money unless you switch it on).
3. **Income:** payment stages are read from the Mode of Payment lines in your scope text. Tap Add payment to record amount, date and mode. Extra work is added as other income.
4. **Expenses:** amount, category (you can add your own), paid to, date, room, note, optional bill photo, and "Not paid yet" for credit purchases (see Bills to pay).
5. **Profit:** profit so far = received - spent. Profit on contract = contract - spent. If you enter "Still to spend" it becomes the expected final profit. There is no budget to fill in.
6. **Reports & backup:** money received, spent and profit for a period, PDF report, CSV for Excel, and a backup file (with or without bill photos). Money records and bill photos are stored only on this phone, so back them up.

## In-app user guide

Home and Settings link to a simple-English guide (`/guide`) that covers every screen and option. It works offline. The text lives in `src/data/guide.ts`; update it when screens change.
