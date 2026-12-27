import { useState } from 'react';

const FLOWS = {
  segregated: [
    { step: '1. Clean Source Sort', desc: 'PET bottle goes into Blue Dry; banana peel goes into Green Wet.' },
    { step: '2. Waste-Picker / MRF', desc: 'Dry waste stays unsoiled, earning higher income for SWaCH-style collectors.' },
    { step: '3. Recycling / Composting', desc: 'PET becomes rPET yarn/benches; wet waste becomes compost or biogas.' },
    { step: '4. Net Result', desc: 'Lower methane, cleaner rivers, safer working conditions, circular value.' },
  ],
  mixed: [
    { step: '1. Mixed Bin', desc: 'Food gravy & tissues soak newspaper, cardboard, and plastic.' },
    { step: '2. Rejected by Recyclers', desc: 'Contaminated dry waste loses 70–90% of recycling value.' },
    { step: '3. Landfill Dumping', desc: 'Wet waste buried without oxygen releases methane (potent GHG).' },
    { step: '4. Net Result', desc: 'Toxic leachate pollutes groundwater & triggers fire hazards.' },
  ],
};

export function Journey() {
  const [path, setPath] = useState<'segregated' | 'mixed'>('segregated');

  return (
    <section>
      <h2>The Waste Journey</h2>
      <p className="mut">See what actually happens after you walk away from the bin.</p>
      <div className="tabs">
        <button className={path === 'segregated' ? 'on' : ''} onClick={() => setPath('segregated')}>
          Segregated Path (Right)
        </button>
        <button className={path === 'mixed' ? 'on' : ''} onClick={() => setPath('mixed')}>
          Mixed Waste Path (Wrong)
        </button>
      </div>
      <div className="grid-4">
        {FLOWS[path].map((item) => (
          <div className={`box ${path === 'segregated' ? 'ok-border' : 'no-border'}`} key={item.step}>
            <h3>{item.step}</h3>
            <p className="mut">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}