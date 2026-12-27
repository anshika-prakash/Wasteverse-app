import type { BinCategory } from '../types/contracts';

export interface BinRule {
  id: BinCategory;
  label: string;
  color: string;
  bgSoft: string;
  swmTag: string;
  accepts: string[];
  avoid: string[];
}

export const BIN_RULES: Record<BinCategory, BinRule> = {
  wet: {
    id: 'wet',
    label: 'Wet Waste',
    color: '#2e7d32',
    bgSoft: '#e6f4ea',
    swmTag: 'Green Bin • Biodegradable',
    accepts: ['Fruit & veggie peels', 'Cooked food scraps', 'Dry leaves', 'Tea grounds', 'Eggshells'],
    avoid: ['Plastic bags', 'Foil', 'Sanitary waste', 'Batteries'],
  },
  dry: {
    id: 'dry',
    label: 'Dry Waste',
    color: '#1565c0',
    bgSoft: '#e3f2fd',
    swmTag: 'Blue Bin • Recyclable / Dry',
    accepts: ['Clean PET bottles', 'Newspaper & cardboard', 'Tin/aluminium cans', 'Rinsed Tetra Pak', 'Clean wrappers'],
    avoid: ['Food-soiled paper', 'Wet napkins', 'Syringes', 'Liquids'],
  },
  hazardous: {
    id: 'hazardous',
    label: 'Hazardous / Sanitary',
    color: '#c62828',
    bgSoft: '#ffebee',
    swmTag: 'Red Bin • Wrap Separately',
    accepts: ['Used sanitary pads (wrapped)', 'Bandages', 'Expired medicines', 'Paint cans', 'Broken glass (wrapped)'],
    avoid: ['Loose sharps', 'Organic food', 'Clean paper'],
  },
  ewaste: {
    id: 'ewaste',
    label: 'E-Waste',
    color: '#6a1b9a',
    bgSoft: '#f3e5f5',
    swmTag: 'Collection Drop-Box • Electronics',
    accepts: ['Dead AA/AAA batteries', 'Broken chargers & cables', 'Old earphones', 'LED bulbs', 'Power banks'],
    avoid: ['Mixing with wet or regular dry bins (fire/toxic risk)'],
  },
};

export const BIN_ORDER: BinCategory[] = ['wet', 'dry', 'hazardous', 'ewaste'];