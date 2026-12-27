export function About() {
  return (
    <section>
      <h2>About WasteVerse</h2>
      <div className="box">
        <h3>Honest Architecture</h3>
        <p>WasteVerse separates <b>what you throw</b> (AI Vision / Product Barcode) from <b>where you throw it</b> (signed Bin QR), backed by anti-cheat rules and human Eco-Captain spot checks.</p>
      </div>
      <div className="box">
        <h3>Current Build Status</h3>
        <p className="mut">Frontend v2 (React + Vite + TypeScript + Zustand) with live webcam QR & Open Food Facts barcode scanners. Cloud auth, Firestore persistence, and server-side AI Vision proxy plug into <code>src/services/httpApi.ts</code> via <code>VITE_USE_MOCK=false</code>.</p>
      </div>
      <div className="box">
        <h3>Team GreenCode</h3>
        <p>Arya Bhaiya, Anshika Prakash, Anusha Wani<br />Vishwakarma Institute of Technology, Pune<br />WasteChakra Techathon 2026</p>
      </div>
    </section>
  );
}