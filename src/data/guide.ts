export type Block = { p: string } | { ol: string[] } | { ul: string[] } | { tip: string }

export interface GuideSection {
  id: string
  title: string
  blocks: Block[]
}

/** The in-app user guide. Plain words, short sentences. */
export const GUIDE: GuideSection[] = [
  {
    id: 'about',
    title: 'What this app does',
    blocks: [
      { p: 'This app helps you make a price estimate (quotation) for an interior project in about 10 minutes. You type the sizes and prices room by room. The app adds everything up and makes a neat PDF with your logo that you can send to your customer on WhatsApp.' },
      { p: 'After the customer says yes, the app can also keep track of the money: what the customer has paid, what you have spent, and how much profit you made.' },
      { p: 'The app has two parts:' },
      { ul: ['1 · Estimates: make and send quotations.', '2 · Projects & Finance: track money after a customer confirms.'] },
      { tip: 'Everything you type is saved on your own phone. It is not sent to anyone. Nobody else can see it. No internet is needed to use it.' },
    ],
  },
  {
    id: 'setup',
    title: 'First time: set up your business',
    blocks: [
      { p: 'The first time you open the app, it asks you to set up your business. This takes about one minute. You choose one of three options:' },
      { ul: [
        'I have a logo: tap it, pick your logo picture (PNG or JPG) from your phone. The app picks your colours from the logo. Tap a colour box if you want another colour. Type your business name and tap "Looks good".',
        'Create a logo for me: type your business name (and a tagline if you like). The app shows six logo designs. Tap the one you like. Tap "More designs" to see new ones. Then tap "Use this logo".',
        'I have a setup file: use this only if someone sent you a setup file for your business. Tap it and choose the file. Everything is filled in for you.',
      ] },
      { p: 'Last step: check the preview, type your name and phone number (they are printed on every PDF page), and tap "Start using ...".' },
      { tip: 'You can change the logo, colours, name and phone later in Settings.' },
    ],
  },
  {
    id: 'home',
    title: 'The Home screen',
    blocks: [
      { ul: [
        '+ Start new estimate: begin a new quotation.',
        'Open existing: see all your estimates, search them, change their status, or open a file sent to you.',
        'Projects & Finance: see your running projects and this month\'s money in and out.',
        'Continue where you left off: if you stopped in the middle of an estimate, tap Resume to carry on.',
        '⚙ Settings (top right): your logo, contact details, standard text and add-on prices.',
        'User guide: this page.',
      ] },
    ],
  },
  {
    id: 'new',
    title: 'Making a new estimate, step by step',
    blocks: [
      { p: 'Tap "+ Start new estimate". There are 5 steps. The app saves by itself after every change, so you will not lose your work if you close the app.' },
      { ol: [
        'Customer details',
        'Property setup (which rooms)',
        'Rooms and units (sizes and prices)',
        'Add-ons (extra works)',
        'Summary (totals and PDF)',
      ] },
      { p: 'STEP 1: Customer details' },
      { ul: [
        'Property type: Apartment, Villa or Commercial (office, shop, clinic). Choose the one that fits. This changes the room list and some labels.',
        'Customer name, house or flat number (shop or office number for commercial), block or address, and project name. The name, number and project name must be filled in. They are printed on the PDF.',
        'Date: today\'s date by default. You can change it.',
        'Below the form you can see how the PDF header will look.',
      ] },
      { p: 'Tap "Next: property type" to continue.' },
      { p: 'STEP 2: Property setup' },
      { ul: [
        'Apartment or Villa: use the + and − buttons for the number of bedrooms and bathrooms. Switch on the spaces that the customer has (Living, Kitchen, Pooja, Dining, Utility, Balcony; villas also get Staircase, Second living, Terrace, Car porch).',
        'Commercial: switch on Reception, MD room, Conference hall, Workstations, Pantry, Store, Showroom. Use + and − for the number of Cabins and Washrooms.',
        'Custom spaces: tap "+ Add custom space" to add any room not in the list, for example "Study room". Tap it again to rename or remove it.',
        'At the bottom the app tells you how many rooms will be created. If you change something later, rooms that already have prices are kept safe and the app asks before removing anything.',
      ] },
      { p: 'Tap "Continue to rooms".' },
      { p: 'STEP 3: Rooms and units' },
      { p: 'You see a list of rooms with their totals. Tap a room to open it. Inside a room you add "units". A unit is one item, for example "TV unit", "Wardrobe" or "Kitchen base".' },
      { ul: [
        'The app suggests common units for each room. Tap a suggestion to add it, or tap "+ Add custom unit" to type your own name.',
        'For each unit you choose how to price it (see the next section).',
        'Tap a unit to change it. To remove it, open it and tap Delete.',
        'When a room is finished, tap "Done with this room". Rooms are marked Start, In progress or Done so you can see what is left.',
        'A room with no units is left out of the PDF. You do not have to fill every room.',
      ] },
      { p: 'Tap "Continue to add-ons" when you finish. If some rooms are still empty, the app asks "Continue anyway?".' },
      { p: 'STEP 4: Add-ons. See the section on Add-ons below.' },
      { p: 'STEP 5: Summary. See the section on Summary and PDF below.' },
    ],
  },
  {
    id: 'units',
    title: 'Entering sizes and prices for a unit',
    blocks: [
      { p: 'When you add or open a unit, choose one of three ways to price it:' },
      { ul: [
        'Per sft: for items priced by area. Enter height and width, and the rate per square foot. The app works out the area (sft) and the price for you.',
        'Fixed price: you type one price for the whole item.',
        'Qty × price: you type how many pieces and the price of one piece (for example 3 chairs).',
      ] },
      { p: 'For "Per sft" you can enter the size in Feet or in Inches. "Feet" is first and is the default. You can type decimals, like 7.5 feet. The PDF always shows the size in inches.' },
      { ul: [
        'The area is height × width ÷ 144 (in inches), rounded to a whole number.',
        'If you want a different sft number, you can type your own sft. The app then uses yours.',
        'The rate you type is remembered and filled in the next time.',
        'Qty: if the same item is needed more than once, change the quantity.',
      ] },
      { p: 'At the bottom you always see the price. Tap "Save unit". Use "Save and add another" if you have more units to add.' },
    ],
  },
  {
    id: 'addons',
    title: 'Add-ons (extra works)',
    blocks: [
      { p: 'Add-ons are extra works that are not inside the rooms: for example ceiling work, electrical work, paint, flooring. They are called Section B in the PDF.' },
      { ul: [
        'Each add-on has a switch. Only the add-ons that are switched ON are added to the total and shown in the PDF.',
        'Tap the name to change its name, details or amount.',
        'Tap "+ Add" to make your own add-on for this estimate.',
        'The list a new estimate starts with can be changed in Settings > Default add-ons & prices.',
      ] },
      { tip: 'New add-ons start switched OFF. Switch ON only what the customer needs.' },
    ],
  },
  {
    id: 'summary',
    title: 'Summary, scope of work and the PDF',
    blocks: [
      { p: 'The Summary shows every room total, Section A (rooms), Section B (add-ons) and the final amount.' },
      { ul: [
        'Customer status: tell the app where the customer is: Draft, Sent, Negotiating, Finalised or Lost. See the "Tracking customers" part below.',
        'Discount (optional): choose None, Amount ₹ or Percent %. The app shows the amount after discount. It warns you if the discount is more than the total.',
        'GST (optional): choose No GST, 5%, 12%, 18%, or type another rate. GST is added after the discount.',
        'Include terms and conditions: switch ON to add the terms pages to the PDF. Switch OFF to leave them out.',
        'Scope of work for this project: this is the last check before the PDF. Tap "Edit scope of work" to change materials, brands and payment terms for THIS project only. Just type; it saves by itself. Your standard text in Settings is not changed.',
        'Preview PDF: see the PDF on your screen before sending.',
        'Save / share PDF: on iPhone and Android this opens the share menu so you can send it on WhatsApp, email or save it. On a computer it downloads the PDF. The file is named CustomerName_ProjectName_HouseNo.pdf.',
        'Export .janvi file: saves the whole estimate in a small file. Use it to keep a backup or to move the estimate to another phone.',
        'Mark as final: marks the estimate as complete and makes it view-only. To change it later, tap "Edit estimate" and confirm.',
      ] },
    ],
  },
  {
    id: 'open',
    title: 'Open existing: find and manage your estimates',
    blocks: [
      { ul: [
        'On this device: all estimates saved on this phone, newest first. Type in the search box to find a customer, project or house number.',
        'Tap an estimate to open it and carry on.',
        'Swipe a row to the left (or tap ⋯) to see Edit details and Delete. Delete asks you to confirm first.',
        'Status buttons at the top (All, Draft, Sent, Negotiating, Finalised, Lost) show only estimates with that status. The numbers show how many.',
        '"Open value" is the total of estimates that are Sent or Negotiating. "Win rate" is how many decided estimates the customers accepted.',
        'Files and iCloud: open an estimate file (.janvi) that was sent to you on WhatsApp or saved in Files or Drive. If the same estimate is already on your phone, the app asks you whether to replace it or keep both. It never replaces anything without asking.',
      ] },
    ],
  },
  {
    id: 'status',
    title: 'Tracking customers (Draft, Sent, Negotiating, Finalised, Lost)',
    blocks: [
      { p: 'Open an estimate and go to the Summary. Under "Customer status" tap the status that is true now:' },
      { ul: [
        'Draft: you are still preparing it.',
        'Sent: you have sent it to the customer.',
        'Negotiating: the customer is discussing the price.',
        'Finalised: the customer said yes. See the next part.',
        'Lost: the customer said no. The app asks for a reason (price too high, chose someone else, postponed, other) so you can learn from it.',
      ] },
    ],
  },
  {
    id: 'projects',
    title: 'Projects & Finance: money after the customer says yes',
    blocks: [
      { p: 'FINALISE THE PROJECT' },
      { ol: ['Open the estimate and go to the Summary.', 'Tap "Customer confirmed: finalise".', 'Check the contract value and the start date. If the estimate has GST, you can choose whether GST counts in your project money (it is OFF by default, so profit ignores GST).', 'Tap "Create project".'] },
      { p: 'The project is saved with the amount the customer agreed. Open it any time from Home > Projects & Finance.' },
      { p: 'THE FOUR TABS OF A PROJECT' },
      { ul: [
        'Overview: Contract value (what the customer agreed to pay), Received (money you got), Balance due (still to receive), Spent (your costs), Cash in hand (received minus what you actually paid out).',
        'Profit so far = money received minus money spent.',
        'Profit on contract = contract value minus money spent. The percent next to it is your margin.',
        '"Still to spend (optional)": if you know how much more you will spend, type it. The app then shows the "Expected final profit". You can leave it blank.',
        'Where the money went: your spending by category (labour, plywood, hardware ...), so you can see the biggest costs.',
        'Edit (next to contract value): change the amount if the customer agreed a new final price.',
        'Mark project completed, or Reopen, or Delete project (this asks you to confirm and removes the money records of this project).',
      ] },
      { p: 'INCOME TAB (money received)' },
      { ul: [
        'The payment stages (for example 25% Advance, 30% after carpentry ...) are taken from the "Mode of Payment" lines in your scope of work. Each stage shows the amount due and whether it is Pending or Paid.',
        'Tap "Add payment received" or "Add payment" on a stage. Type the amount (it is already filled with the amount due), the date and how it was paid (UPI, Bank, Cash, Cheque, Other).',
        'The customer can pay a part. The stage shows how much has been received.',
        'Extra work: choose "Extra work / other" and write what it is for.',
        'Tap "Edit" on a stage to change its name or amount, or "+ Add payment stage" to make a new one.',
        'Tap a payment to change or delete it.',
      ] },
      { p: 'EXPENSES TAB (money spent)' },
      { ol: ['Tap "+ Add expense".', 'Type the amount and choose a category. You can type your own new category and tap Add.', 'Optional: who you paid, the date, the room, and a note.', 'Optional: tap "Add bill photo" to take a photo of the bill or pick one from your gallery.', 'Tap "Save expense".'] },
      { ul: [
        'Not paid yet (pay later): switch this on when you bought on credit. The cost counts right away, and the bill shows in "Bills to pay" until you mark it paid.',
        'View by category (tap a category to see its entries) or by date. At the bottom you see the total spent.',
        'Tap an expense to change or delete it.',
      ] },
      { p: 'BILLS TAB' },
      { ul: ['All bill photos of this project in one place. Tap a photo to see it full screen. Tap the picture to zoom. You can Share it (for example to your accountant) or remove it.', 'Use the category buttons to see only some bills.'] },
      { p: 'BILLS TO PAY' },
      { ul: ['On the Projects screen tap "Bills to pay". It lists all unpaid bills from all projects with the date to pay by. Overdue bills are shown in red. Tap "Mark paid" when you pay.'] },
      { p: 'REPORTS & BACKUP' },
      { ul: [
        'Choose This month, Last 3 months, This year or All time. You see money received, money spent, profit and margin, and the profit of each project.',
        'Download PDF report: a one-page report with your logo.',
        'Export to Excel (CSV): a file that opens in Excel with every payment and expense.',
        'Backup with bills / without bills: saves all your money records in one file. Keep it safe (for example send it to yourself on WhatsApp or save it in Drive).',
        'Restore from backup: use this on a new phone. It adds the records back and removes nothing.',
      ] },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    blocks: [
      { p: 'Open Settings with "⚙ Settings" at the top of the Home screen.' },
      { ul: [
        'Business profile, logo & colours: change your logo (upload one or create one), business name, tagline and colours. Here you can also Share a setup file (to set up another phone) or Import one.',
        'Contact details: the name and phone number printed under the logo on every PDF page.',
        'Standard scope of work: the standard material and terms text every NEW estimate starts with. You can change it, and "Reset" brings back the original. Old estimates are not changed.',
        'Default add-ons & prices: the extra works every NEW estimate starts with. Add, change or remove them.',
      ] },
      { tip: 'Scope of work can be different for every project. Change it for one project on that estimate\'s Summary screen, just before making the PDF.' },
    ],
  },
  {
    id: 'safe',
    title: 'Keep your data safe',
    blocks: [
      { ul: [
        'Your estimates, money records and bill photos are stored only on your phone.',
        'If you lose the phone, clear the browser data or uninstall the app, they are gone. A backup protects you.',
        'Estimates: on the Summary tap "Export .janvi file" and keep the file safe.',
        'Money records and bills: Projects & Finance > Reports & backup > Backup with bills.',
        'Do this regularly, for example once a week.',
      ] },
    ],
  },
  {
    id: 'install',
    title: 'Put the app on your phone, and update it',
    blocks: [
      { p: 'INSTALL ON iPHONE' },
      { ol: ['Open the app link in Safari (not another browser).', 'Tap the Share button (a square with an arrow).', 'Tap "Add to Home Screen", then "Add".', 'Open it from the new icon on your Home Screen.'] },
      { p: 'INSTALL ON ANDROID' },
      { ol: ['Open the app link in Chrome.', 'Tap the three dots at the top right.', 'Tap "Install app" or "Add to Home screen".', 'Open it from the new icon.'] },
      { tip: 'Install the app AFTER you finish the first-time setup, so the icon and name are yours.' },
      { p: 'UPDATE THE APP' },
      { ol: ['Connect to the internet.', 'Open the app.', 'Close it completely (swipe it away from recent apps).', 'Open it again. You now have the latest version.'] },
      { p: 'You do not need to uninstall or install again. Your data stays.' },
    ],
  },
  {
    id: 'help',
    title: 'Common problems',
    blocks: [
      { ul: [
        'The PDF does not open or share: tap "Preview PDF" first to check. Then try "Save / share PDF" again. If sharing is not possible the PDF downloads to your Files or Downloads.',
        'I cannot find an estimate: use the search box and check the status button is on "All".',
        'A room is missing: in Property setup switch its space on, or add a custom space.',
        'A price looks wrong: open the unit and check the size unit (Feet or Inches) and the rate.',
        'I deleted something by mistake: deleted estimates and money records cannot be brought back unless you have a backup.',
        'The app looks old after an update: close it fully and open it again while online.',
        'The text on the PDF is wrong: change the scope of work on the Summary screen, or the contact details in Settings, and make the PDF again.',
      ] },
    ],
  },
]
