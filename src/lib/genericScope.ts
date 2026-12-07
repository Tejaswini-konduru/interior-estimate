/** Neutral scope-of-work text for new businesses: no brand names, no prices. Placeholders are in [square brackets]. */
export function genericScopeText(businessName: string, contactName: string): string {
  const b = businessName.trim() || 'our company'
  const c = contactName.trim() || b
  return `## 1. Plywood Specification
We use [thickness and brand] plywood for all box work.
Key Features:
- [Certification, e.g. IS:710 BWP]
- [Water and termite resistance]
Ensures durability and long-lasting performance.

## 2. Hardware Specification
We use [brand] hardware for hinges, channels and fittings.
Key Features:
- Soft-Close Hinges
- Soft-Close Drawer Channels
All hardware ensures smooth operation and long-lasting performance.

## 3. Shutter Finish
We use [laminate / acrylic / veneer, thickness and brand] for all shutters.
Key Features:
- [Feature 1]
- [Feature 2]

## 4. Handles & Accessories
We use [brand / type] handles and knobs for all units.

## 5. Glass Work
We use [brand / type] glass for shutters, partitions and display units.

## 6. Project Handover
Upon completion, the space will be handed over in a neat and ready-to-use condition.
- Complete cleaning of all rooms
- Removal of installation dust and debris

## Important Notes
- Appliances and electronic items are not included in this quotation unless stated.
- Any additional work or design modifications requested during execution will be estimated and charged separately after client approval.
- Any delay in payment may proportionally affect the project timeline.

## Mode of Payment
- [xx]% Advance – At the time of project confirmation.
- [xx]% Payment – [Stage].
- [xx]% Final Payment – At the time of project handover.
All payments together constitute 100% of the project value.

We sincerely thank you for giving ${b} the opportunity to submit this quotation for your project.

If you require any clarifications, modifications, or changes in specifications, please feel free to contact us.

Warm Regards,
${b}
(${c})`
}
