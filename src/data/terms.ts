/**
 * Fixed text printed after the estimate table (taken from the sample estimate PDF).
 * kinds: h = section heading, p = paragraph, label = bold line, b = bullet.
 */
export type TermsBlock = { kind: 'h' | 'p' | 'label' | 'b'; text: string }

export const TERMS_TITLE = 'Scope of work & Material Specifications'

export const TERMS: TermsBlock[] = [
  { kind: 'h', text: '1. Plywood Specification' },
  { kind: 'p', text: 'We use 19mm SIAMPLY CLUB 111 (IS:710 BWP Grade) plywood for all box work.' },
  { kind: 'label', text: 'Key Features:' },
  { kind: 'b', text: 'IS:710 (BWP) Certified' },
  { kind: 'b', text: 'Boiling Water Proof' },
  { kind: 'b', text: 'Anti-Termite & Anti-Borer Treated' },
  { kind: 'b', text: 'Fire-Resistant (Firo-Safe)' },
  { kind: 'b', text: 'Microbial & Fungal Resistant' },
  { kind: 'b', text: 'E0 Emission Compliant' },
  { kind: 'b', text: '4X Lifetime Manufacturer Warranty' },
  { kind: 'p', text: 'Ensures high durability, moisture resistance, and long-lasting performance.' },
  { kind: 'p', text: '(for Long Shutter We Use Merin Brand Black Board (pine wood))' },

  { kind: 'h', text: '2. Hardware Specification' },
  { kind: 'p', text: 'We use premium quality hardware from Hettich.' },
  { kind: 'label', text: 'Key Features:' },
  { kind: 'b', text: 'Soft-Close Hinges' },
  { kind: 'b', text: 'Telescopic / Soft-Close Drawer Channels' },
  { kind: 'b', text: 'Smooth Sliding Systems' },
  { kind: 'b', text: 'Hydraulic Lift-Up Mechanisms' },
  { kind: 'b', text: 'Premium Drawer Systems & Accessories' },
  { kind: 'p', text: 'All hardware ensures smooth operation, silent closing, high durability, and long-lasting performance.' },

  { kind: 'h', text: '3. Shutter Finish – Acrylic' },
  { kind: 'p', text: 'We use 1.5mm Premium Acrylic Sheets for all shutters including kitchen, wardrobes, crockery units, and TV units.' },
  { kind: 'p', text: '(Brands - Advance, Rang, Glaze, Kori etc…)' },
  { kind: 'label', text: 'Key Features:' },
  { kind: 'b', text: '1.5mm Thickness (Full Solid Acrylic)' },
  { kind: 'b', text: '6H Surface Hardness' },
  { kind: 'b', text: 'High Gloss Premium Finish' },
  { kind: 'b', text: 'Anti-Scratch Resistant' },
  { kind: 'b', text: 'Fade-Resistant & Long-Lasting Shine' },
  { kind: 'b', text: 'Smooth & Seamless Edge Finishing' },
  { kind: 'p', text: 'Ensures a luxury appearance, superior durability, and long-term color stability.' },

  { kind: 'h', text: '4. Veneer Finish' },
  { kind: 'p', text: 'We use 4mm Natural Premium Veneer for TV units, wall paneling, and partitions.' },
  { kind: 'label', text: 'Key Features:' },
  { kind: 'b', text: '4mm Thick Natural Veneer' },
  { kind: 'b', text: 'Premium Grade Selection' },
  { kind: 'b', text: '50:50 Glossy & Matte Polish Finish (as per design requirement)' },
  { kind: 'b', text: 'Rich Natural Wood Texture' },
  { kind: 'b', text: 'High-Quality Protective Polish Coating' },
  { kind: 'p', text: 'Ensures a luxury natural wood appearance, elegant finish, and long-lasting durability.' },

  { kind: 'h', text: '5. Handles & Accessories' },
  { kind: 'p', text: 'We use Premium Quality Handles & Knobs for all units.' },
  { kind: 'p', text: '(Handles Worth 50,000/-)' },
  { kind: 'p', text: 'Kitchen Profile Handles - G Profile' },
  { kind: 'label', text: 'Key Feature' },
  { kind: 'b', text: 'Anti-Rust Coated Handles' },
  { kind: 'b', text: 'Premium Finish Knobs & Pull Handles' },
  { kind: 'b', text: 'Corrosion-Resistant Material' },
  { kind: 'b', text: 'Long-Lasting Surface Finish' },
  { kind: 'p', text: 'Ensures durability, smooth grip, and elegant appearance.' },

  { kind: 'h', text: '6. Glass Work' },
  { kind: 'p', text: 'We use Premium Quality Glass for shutters, partitions, and display units.' },
  { kind: 'p', text: '(Saint Gobain Brand)' },
  { kind: 'label', text: 'Key Features:' },
  { kind: 'b', text: 'Smooth Polished Edges' },
  { kind: 'b', text: 'Scratch-Resistant Surface' },
  { kind: 'b', text: 'Safe & Durable Installation' },
  { kind: 'p', text: 'Provides a modern look with safety and long-term performance.' },

  { kind: 'h', text: '7. Edge Finishing & Safety Detailing' },
  { kind: 'p', text: 'All exposed edges and corners will be finished with smooth edge banding and rounded corner detailing.' },
  { kind: 'b', text: 'Smooth Finished Edges on all shutters and panels' },
  { kind: 'b', text: 'Rounded Door Edges (No Sharp Corners)' },
  { kind: 'b', text: 'Child-Safe Corner Finishing' },
  { kind: 'b', text: 'Clean and Seamless Edge Band Application' },
  { kind: 'p', text: 'This ensures enhanced safety, premium appearance, and long-lasting durability, especially for homes with children.' },

  { kind: 'h', text: '8. Project Handover' },
  { kind: 'p', text: 'Upon completion, the flat will be handed over in a neat and ready-to-use condition.' },
  { kind: 'b', text: 'Complete Deep Cleaning of all rooms' },
  { kind: 'b', text: 'Washrooms thoroughly cleaned and sanitized' },
  { kind: 'b', text: 'Balconies cleaned and finished' },
  { kind: 'b', text: 'Full floor cleaning using vacuum and scrubbing machines' },
  { kind: 'b', text: 'Removal of installation dust and debris' },
  { kind: 'p', text: 'We ensure the space is delivered in a clean, fresh, and presentable condition at the time of handover.' },

  { kind: 'h', text: 'Important Notes' },
  {
    kind: 'b',
    text: 'Kitchen appliances such as chimney, hob, oven, microwave, refrigerator, and other electronic items are not included in this quotation. These can be arranged separately upon request at additional cost.',
  },
  {
    kind: 'b',
    text: 'Any additional work, design modifications, or extra items requested during the execution stage will be estimated and charged separately after client approval.',
  },
  {
    kind: 'b',
    text: 'To ensure quality standards and warranty support, all materials for this project will be sourced and supplied by Janvi Interiors only.',
  },
  {
    kind: 'b',
    text: 'We kindly request your support in adhering to the agreed payment schedule. Timely payments will help us maintain smooth workflow and ensure on-time project completion and handover.',
  },
  { kind: 'b', text: 'Any delay in payment may proportionally affect the project timeline.' },

  { kind: 'h', text: 'Mode of Payment' },
  { kind: 'b', text: '25% Advance – At the time of project confirmation.' },
  { kind: 'b', text: '25% Payment – Upon design finalization and prior to commencement of site work/material production.' },
  { kind: 'p', text: '(Total 50% payable before execution begins.)' },
  { kind: 'b', text: '30% Payment – Upon completion of box/structural work.' },
  { kind: 'b', text: '15% Payment – Before installation of glass work and handles.' },
  { kind: 'b', text: '5% Final Payment – At the time of project handover.' },
  { kind: 'p', text: 'All payments together constitute 100% of the project value.' },
  {
    kind: 'p',
    text: 'We kindly request your cooperation in adhering to the above schedule to ensure smooth workflow and timely project completion.',
  },
]

export const CLOSING: string[] = [
  'We sincerely thank you for giving Janvi Interiors the opportunity to submit this quotation for your project.',
  'If you require any clarifications, modifications, or changes in specifications, please feel free to contact us. We will be happy to revise the estimate and assist you accordingly.',
  'We look forward to your valuable confirmation and to creating a beautiful space for you.',
  'Thanking you once again for your trust and support.',
]

export const SIGN_OFF = ['Warm Regards,', 'Janvi Interiors', '(SivaKrishna Sunkara)']
