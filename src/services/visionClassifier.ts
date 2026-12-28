import type { BinCategory, ClassifyWasteResponse } from '../types/contracts';

// Real client-side waste classifier powered by TensorFlow.js MobileNet (lazy-loaded!)
// Zero API keys, zero server cost, runs directly on user's laptop/phone browser!

type MobileNetModel = {
  classify: (
    img: HTMLImageElement | HTMLCanvasElement,
    topk?: number,
  ) => Promise<{ className: string; probability: number }[]>;
};

let modelPromise: Promise<MobileNetModel> | null = null;

async function getModel(): Promise<MobileNetModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      const mobilenet = await import('@tensorflow-models/mobilenet');
      return mobilenet.load({ version: 2, alpha: 0.5 });
    })();
  }
  return modelPromise;
}

interface MappingRule {
  keywords: string[];
  category: BinCategory;
  friendly: string;
  reason: string;
  prepTip: string;
  spoof?: boolean;
}

const RULES: MappingRule[] = [
  // Potential screen/photo spoof detection
  {
    keywords: ['monitor', 'screen', 'television', 'laptop', 'desktop computer', 'web site', 'oscilloscope'],
    category: 'ewaste',
    friendly: 'Electronic Screen / Device',
    reason: 'Looks like a screen or electronics display — if you are photographing a phone/laptop screen of waste, please scan the real physical item!',
    prepTip: 'If actually recycling an old monitor/laptop, hand it to an authorized E-Waste center.',
    spoof: true,
  },
  // E-WASTE
  {
    keywords: ['cellular telephone', 'cellphone', 'mobile phone', 'smartphone', 'ipod', 'remote control', 'mouse', 'keyboard', 'hair dryer', 'toaster', 'kettle', 'router', 'modem', 'headphone', 'earphone', 'microphone', 'camera', 'battery', 'bulb', 'lamp', 'radio', 'speaker', 'usb', 'cable', 'cord', 'plug', 'charger', 'calculator', 'watch', 'clock', 'printer', 'joystick', 'laptop', 'notebook'],
    category: 'ewaste',
    friendly: 'Electronic Item (E-Waste)',
    reason: 'Contains circuit boards, copper, or lithium/heavy-metal cells — never mix into Wet or regular Blue Dry bins.',
    prepTip: 'Remove & tape batteries, factory-reset smart devices, and drop at an E-Waste collection box.',
  },
  // HAZARDOUS / SANITARY
  {
    keywords: ['syringe', 'needle', 'band aid', 'bandage', 'pill bottle', 'medicine', 'diaper', 'razor', 'cleaver', 'knife', 'scissors', 'thermometer', 'mask', 'paint', 'chemical', 'aerosol', 'spray', 'polish', 'lighter', 'matchstick', 'firecracker'],
    category: 'hazardous',
    friendly: 'Hazardous / Sharp / Sanitary Item',
    reason: 'Can injure sanitation workers or contaminate soil and water if mixed into normal bins.',
    prepTip: 'Wrap thickly in newspaper/cardboard, seal safely, mark with a red dot/label, and place in the Red bin.',
  },
  // WET (Biodegradable)
  {
    keywords: ['banana', 'apple', 'orange', 'lemon', 'lime', 'fig', 'pineapple', 'strawberry', 'pomegranate', 'mango', 'cucumber', 'broccoli', 'cauliflower', 'cabbage', 'carrot', 'corn', 'mushroom', 'potato', 'bell pepper', 'zucchini', 'eggplant', 'tomato', 'onion', 'garlic', 'bread', 'bagel', 'pretzel', 'pizza', 'burger', 'burrito', 'hotdog', 'sandwich', 'rice', 'plate', 'guacamole', 'salad', 'flower', 'daisy', 'rose', 'sunflower', 'leaf', 'leaves', 'acorn', 'nut', 'peanut', 'egg', 'coconut', 'tea', 'espresso', 'food', 'fruit', 'vegetable'],
    category: 'wet',
    friendly: 'Organic / Food Waste',
    reason: 'Biodegradable organic waste turns into rich compost or biogas when segregated cleanly.',
    prepTip: 'Remove plastic stickers/bags/foil and drop loose into the Green Wet bin. (If greasy pizza box bottom -> Green; clean lid -> Blue!)',
  },
  // DRY (Recyclables)
  {
    keywords: ['water bottle', 'plastic bag', 'bottle', 'beer bottle', 'wine bottle', 'pop bottle', 'pill', 'can', 'tin', 'carton', 'packet', 'envelope', 'book', 'magazine', 'newspaper', 'comic', 'cardboard', 'box', 'paper', 'cup', 'coffee mug', 'mug', 'jar', 'jug', 'glass', 'goblet', 'beaker', 'pitcher', 'bowl', 'bucket', 'pail', 'tub', 'soap dispenser', 'lotion', 'perfume', 'sunscreen', 'tube', 'pen', 'pencil', 'ruler', 'binder', 'shoe', 'sandal', 'slipper', 'sock', 'shirt', 'jersey', 'jeans', 'towel', 'napkin', 'tissue', 'bag', 'backpack', 'purse', 'wallet', 'umbrella', 'foil', 'pan', 'fork', 'spoon', 'straw', 'vase', 'pot', 'tray', 'container'],
    category: 'dry',
    friendly: 'Dry / Recyclable Packaging',
    reason: 'Dry paper, plastic, glass, and metal retain recycling value when kept free of food grease and moisture.',
    prepTip: 'Empty, rinse if soiled, flatten cartons/PET bottles, and place in the Blue Dry bin. (Food-soiled paper/tissues -> Green Wet!)',
  },
];

// Special handling for tissues/napkins/pizza which are commonly contaminated
const TRICKY_NOTE: Record<string, { category: BinCategory; reason: string; prepTip: string }> = {
  tissue: {
    category: 'wet',
    reason: 'Used tissues/napkins are food-soiled and ruin dry paper recycling batches.',
    prepTip: 'Food-only soiled tissue -> Green Wet; chemical/bodily waste -> Red Hazardous.',
  },
  napkin: {
    category: 'wet',
    reason: 'Food-soiled napkins cannot be recycled with clean dry paper.',
    prepTip: 'Keep clean dry paper in Blue; used/soiled napkins go to Green Wet.',
  },
  pizza: {
    category: 'wet',
    reason: 'Grease ruins cardboard fibers in paper mills.',
    prepTip: 'Tear in half! Clean lid -> Blue Dry, greasy base -> Green Wet.',
  },
};

function mapLabel(label: string): MappingRule | null {
  const low = label.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((kw) => low.includes(kw))) {
      return rule;
    }
  }
  return null;
}

/** Real 64-bit difference hash (dHash) on a 9×8 grayscale canvas for duplicate photo detection */
export async function computePerceptualHash(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 9;
      c.height = 8;
      const ctx = c.getContext('2d');
      if (!ctx) return resolve('hash-fallback');
      ctx.drawImage(img, 0, 0, 9, 8);
      const pixels = ctx.getImageData(0, 0, 9, 8).data;
      let bits = '';
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const idxL = (y * 9 + x) * 4;
          const idxR = (y * 9 + x + 1) * 4;
          const lumL = 0.299 * pixels[idxL] + 0.587 * pixels[idxL + 1] + 0.114 * pixels[idxL + 2];
          const lumR = 0.299 * pixels[idxR] + 0.587 * pixels[idxR + 1] + 0.114 * pixels[idxR + 2];
          bits += lumL > lumR ? '1' : '0';
        }
      }
      let hex = '';
      for (let i = 0; i < 64; i += 4) {
        hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
      }
      resolve(hex);
    };
    img.onerror = () => resolve('hash-error');
    img.src = dataUrl;
  });
}

export async function classifyImageOnDevice(
  previewDataUrl: string,
): Promise<ClassifyWasteResponse> {
  const imageHash = await computePerceptualHash(previewDataUrl);

  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('Could not load captured image'));
    img.src = previewDataUrl;
  });

  const model = await getModel();
  const preds = await model.classify(img, 5);

  const topPredictions = preds.map((p) => {
    const cleanLabel = p.className.split(',')[0].trim();
    const mapped = mapLabel(p.className);
    return {
      label: cleanLabel,
      probability: p.probability,
      mappedCategory: mapped ? mapped.category : null,
    };
  });

  // Pick the highest-probability prediction that maps cleanly to a waste rule
  const firstMatch = preds.find((p) => mapLabel(p.className) !== null);
  const top = firstMatch ?? preds[0];
  const rule = top ? mapLabel(top.className) : null;
  const rawName = top ? top.className.split(',')[0].trim() : 'Unknown object';

  // Check special tricky overrides
  const lowerTop = (top?.className ?? '').toLowerCase();
  const trickyKey = Object.keys(TRICKY_NOTE).find((k) => lowerTop.includes(k));
  const tricky = trickyKey ? TRICKY_NOTE[trickyKey] : null;

  if (!rule) {
    return {
      itemName: rawName,
      category: 'dry',
      confidence: top ? Math.min(top.probability, 0.48) : 0.2,
      isWasteItem: false,
      isScreenOrPhotoSpoof: false,
      reason: `Detected "${rawName}", which isn't clearly mapped to a waste category. Confirm manually from our 100-item guide below!`,
      prepTip: 'When unsure, pick the exact item manually before scanning the bin QR.',
      topPredictions,
      source: 'on_device_tfjs',
      imageHash,
    };
  }

  return {
    itemName: `${rawName.charAt(0).toUpperCase() + rawName.slice(1)} (${rule.friendly})`,
    category: tricky ? tricky.category : rule.category,
    confidence: top.probability,
    isWasteItem: !rule.spoof,
    isScreenOrPhotoSpoof: Boolean(rule.spoof && top.probability >= 0.45),
    reason: tricky ? tricky.reason : rule.reason,
    prepTip: tricky ? tricky.prepTip : rule.prepTip,
    topPredictions,
    source: 'on_device_tfjs',
    imageHash,
  };
}
