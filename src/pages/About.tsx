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
          WasteVerse separates <b>what you throw</b> (on-device TensorFlow.js MobileNet AI + live Open Food Facts Barcode + 100-item Encyclopedia) from <b>where you throw it</b> (signed Bin QR), backed by anti-cheat rules (cooldown, daily cap, 64-bit dHash duplicate check, bin-category matching) and Eco-Captain spot checks.
        </p>
      </div>
      <div className="box">
        <h3>3 Role-Separated Portals & Dual Deployment Modes</h3>
        <p className="mut">
          • <b>Student / Family Portal:</b> Quiz, 100-item Search, Scanner, Eco-Biome & Eco-League.<br />
          • <b>Eco-Captain Portal:</b> Trained student monitor workspace to log class disposals & run Bin Contamination Audits from 1 shared tablet/phone.<br />
          • <b>Teacher / Admin Portal:</b> Analytics, final flagged approvals, Bin Registry & QR rotation, printable posters & CSV reports.<br />
          • <b>Home Mode vs School Kiosk Mode:</b> Switches active bin scope (household vs campus), daily family check-in vs shared class tablet tagging.
        </p>
      </div>
      <div className="box">
        <h3>Privacy Note (DPDP Act 2023)</h3>
        <p className="mut">
          On-device classification runs inside the browser — raw photos never leave the device. In production, school mode uses anonymous class handles and ephemeral classification only.
        </p>
      </div>
      <div className="box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ marginBottom: 4 }}>Team GreenCode</h3>
          <p className="mut" style={{ margin: 0 }}>Anshika Prakash, Anusha Wani, Arya Bhaiya • Vishwakarma Institute of Technology, Pune • WasteChakra Techathon 2026</p>
        </div>
        <div className="btn-row">
          <Link className="btn secondary" to="/portal">Switch Portal / Role</Link>
          <button className="chip" onClick={resetDemo}>{t.actions.reset}</button>
        </div>
      </div>
    </section>
  );
}
