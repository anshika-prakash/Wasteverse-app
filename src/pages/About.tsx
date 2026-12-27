import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';

export function About() {
  const { language, resetDemo } = useAppStore();
  const t = useT(language);

  return (
    <section>
      <h2>{t.titles.about}</h2>
      <div className="box">
        <h3>Honest Architecture</h3>
        <p>
          WasteVerse separates <b>what you throw</b> (AI Vision / Product Barcode / 100-item Encyclopedia) from <b>where you throw it</b> (signed Bin QR), backed by anti-cheat rules (cooldown, daily cap, duplicate image hash, bin-category matching) and Eco-Captain spot checks.
        </p>
      </div>
      <div className="box">
        <h3>Built for Indian Reality</h3>
        <p className="mut">
          • Aligned with <b>India SWM Rules 2016 & PMC Pune</b> (Green Wet, Blue Dry, Red Sanitary/Hazardous, Purple E-Waste).<br />
          • Dual <b>Home Mode</b> (parent + child) & <b>Eco-Captain Kiosk Mode</b> — built around school smartphone bans.<br />
          • Multilingual starter interface: <b>English / मराठी / हिंदी</b>.<br />
          • Installable <b>PWA</b> today + clean <b>Capacitor Android</b> & <b>HTTP API</b> handoff docs for teammates.
        </p>
      </div>
      <div className="box">
        <h3>Privacy Note (DPDP Act 2023)</h3>
        <p className="mut">
          In production, images are resized client-side, classified ephemerally, and discarded immediately without storing raw student faces or home backgrounds. School mode uses anonymous class handles.
        </p>
      </div>
      <div className="box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ marginBottom: 4 }}>Team GreenCode</h3>
          <p className="mut" style={{ margin: 0 }}>Anshika Prakash, Anusha Wani, Arya Bhaiya • Vishwakarma Institute of Technology, Pune • WasteChakra Techathon 2026</p>
        </div>
        <div className="btn-row">
          <Link className="btn secondary" to="/dashboard">Teacher Dashboard</Link>
          <button className="chip" onClick={resetDemo}>{t.actions.reset}</button>
        </div>
      </div>
    </section>
  );
}
