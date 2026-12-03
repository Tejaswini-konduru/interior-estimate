import type { AddOn } from '../types'

/** Add-on list for a new estimate: all OFF, amounts pre-filled from the sample estimate. */
export const DEFAULT_ADDONS: Omit<AddOn, 'id' | 'enabled'>[] = [
  { name: 'Ceiling works', description: 'JSW channel, USG Gypsum Boards', amount: 100000 },
  { name: 'Electrical Wiring in Ceiling & Extra Boards', description: 'Finolex', amount: 30000 },
  { name: 'Electrical Labour Charges till Hand over', amount: 35000 },
  {
    name: 'Profile lights, Ceiling Lights and Hanging lights',
    description: 'Profile lights (Ceiling, Inside Glass doors), Ceiling Lights (Philips 3 in 1), Hanging lights at required places',
    amount: 75000,
  },
  {
    name: 'Paints including material & labor cost along with Bedroom Doors',
    description: 'Asian Royal paints',
    amount: 75000,
  },
  { name: 'Bathroom Flooring Tiles', description: 'For 3 bathrooms', amount: 35000 },
  { name: 'Kitchen Stone work', description: 'Quartz, nano white', amount: 100000 },
  { name: 'Modular Sink for kitchen', description: 'Multifunctional', amount: 40000 },
  {
    name: 'Mosquito doors for all sliding doors',
    description: 'Including Balcony, Kitchen outside & Main door',
    amount: 52000,
  },
  { name: 'Grills in Wash Area & Balcony', amount: 24000 },
  { name: 'Cloth Hangers', description: '2 nos', amount: 8000 },
  { name: 'Additional A/c Unit Provision', amount: 12000 },
]
