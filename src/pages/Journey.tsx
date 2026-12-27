import { useState } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';

const FLOWS = {
  segregated: [
    { step: '1. Clean Source Sort', desc: 'PET bottle -> Blue Dry, banana peel -> Green Wet, wrapped pad -> Red.' },
    { step: '2. Waste-Picker / MRF', desc: 'Clean dry waste preserves material value & boosts income for SWaCH-style collectors.' },
    { step: '3. Recycling / Biogas', desc: 'PET becomes rPET yarn & benches; wet food becomes compost or clean biogas fuel.' },
    { step: '4. Circular Impact', desc: 'Lower methane, cleaner rivers, safer dignity of work & zero landfill overflow.' },
  ],
  mixed: [
    { step: '1. Mixed Bin', desc: 'Curry, tea & wet tissues soak newspapers, cartons, and clean plastics.' },
    { step: '2. Rejected by Recyclers', desc: 'Contaminated dry waste loses 70–90% of recycling value immediately.' },
    { step: '3. Landfill Dumping', desc: 'Buried wet waste releases methane — far more potent than CO₂ over 20 years.' },
    { step: '4. Hidden Cost', desc: 'Toxic leachate pollutes groundwater, triggers dump fires & harms sanitation staff.' },
  ],
};

export function Journey() {
  const { language } = useAppStore();
  const t = useT(language);
  const [path, setPath] = useState<'segregated' | 'mixed'>('segregated');

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.journey}</h2>
          <p className="mut" style={{ margin: 0 }}>Compare what happens after you walk away from a Pune/Indian bin station.</p>
        </div>
        <button className="btn secondary" onClick={() => window.print()}><Printer size={15} /> Print Poster</button>
      </div>

      <div className="tabs">
        <button className={path === 'segregated' ? 'on' : ''} onClick={() => setPath('segregated')}>
          Segregated Path (Right)
        </button>
        <button className={path === 'mixed' ? 'on' : ''} onClick={() => setPath('mixed')}>
          Mixed Waste Path (Wrong)
        </button>
      </div>

      <div className="grid-4">
        {FLOWS[path].map((item, idx) => (
          <div className={`box journey-step ${path === 'segregated' ? 'ok-border' : 'no-border'}`} key={item.step}>
            <div className="step-num">{idx + 1}</div>
            <h3>{item.step}</h3>
            <p className="mut">{item.desc}</p>
            {idx < 3 && <ArrowRight size={16} className="journey-arrow" />}
          </div>
        ))}
      </div>

      <div className="box" style={{ marginTop: 14 }}>
        <h3>Why This Matters in Pune</h3>
        <p className="mut" style={{ margin: 0 }}>
          Pune’s door-to-door model (PMC + waste-picker cooperatives like SWaCH) works best when households and campuses hand over <b>clean, dry recyclables</b> separately from <b>wet organic</b> and <b>wrapped red sanitary</b> waste — reducing direct contact with hazardous sharps and lifting recovery rates.
        </p>
      </div>
    </section>
  );
}
