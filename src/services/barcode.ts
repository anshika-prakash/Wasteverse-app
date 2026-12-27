import type { BinCategory } from '../types/contracts';

export interface BarcodeLookupResult {
  found: boolean;
  barcode: string;
  productName: string;
  packagingSummary: string;
  suggestedCategory: BinCategory;
  prepTip: string;
}

function mapPackagingToBin(tags: string[]): { category: BinCategory; summary: string; tip: string } {
  const joined = tags.join(' ').toLowerCase();
  if (joined.includes('tetra') || joined.includes('brick') || joined.includes('carton')) {
    return { category: 'dry', summary: 'Tetra Pak / Carton', tip: 'Rinse, flatten, and place in the Blue Dry bin.' };
  }
  if (joined.includes('pet') || joined.includes('plastic') || joined.includes('ldpe') || joined.includes('hdpe')) {
    return { category: 'dry', summary: 'Plastic packaging', tip: 'Empty, rinse if soiled, and place in the Blue Dry bin.' };
  }
  if (joined.includes('glass')) {
    return { category: 'dry', summary: 'Glass container', tip: 'Rinse gently; if broken, wrap safely for the Red Hazardous bin.' };
  }
  if (joined.includes('alum') || joined.includes('can') || joined.includes('metal') || joined.includes('tin')) {
    return { category: 'dry', summary: 'Metal can / tin', tip: 'Rinse and toss into the Blue Dry bin.' };
  }
  if (joined.includes('paper') || joined.includes('cardboard')) {
    return { category: 'dry', summary: 'Paper / Cardboard', tip: 'Keep dry & flat. If greasy with food, use the Green bin.' };
  }
  return { category: 'dry', summary: 'Standard packaged item (verify material)', tip: 'Clean dry packaging goes in the Blue Dry bin; food leftovers go in Green.' };
}

export async function lookupProductBarcode(barcode: string): Promise<BarcodeLookupResult> {
  const clean = barcode.replace(/\D/g, '');
  if (!clean) {
    return { found: false, barcode, productName: 'Invalid barcode', packagingSummary: '', suggestedCategory: 'dry', prepTip: 'Try scanning the black-and-white EAN stripes under good light.' };
  }

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=product_name,brands,packaging_tags,packaging`,
    );
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    if (data.status !== 1 || !data.product) {
      return {
        found: false,
        barcode: clean,
        productName: 'Product not in Open Food Facts',
        packagingSummary: 'Unknown packaging',
        suggestedCategory: 'dry',
        prepTip: 'Most clean wrappers/bottles belong in Blue Dry. Use AI Item Scan or ask your Eco-Captain.',
      };
    }

    const p = data.product;
    const tags: string[] = Array.isArray(p.packaging_tags) ? p.packaging_tags : [];
    const mapped = mapPackagingToBin(tags);
    const name = [p.brands, p.product_name].filter(Boolean).join(' ') || `Product ${clean}`;

    return {
      found: true,
      barcode: clean,
      productName: name,
      packagingSummary: p.packaging || mapped.summary,
      suggestedCategory: mapped.category,
      prepTip: mapped.tip,
    };
  } catch {
    return {
      found: false,
      barcode: clean,
      productName: 'Offline or lookup failed',
      packagingSummary: 'Check internet connection',
      suggestedCategory: 'dry',
      prepTip: 'Clean plastic/cans/paper go in Blue Dry; food scraps go in Green Wet.',
    };
  }
}