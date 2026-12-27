import { useMemo, useState } from 'react';
import { Search as SearchIcon, Sparkles, X } from 'lucide-react';
import { WASTE_ITEMS } from '../data/wasteItems';
import { BIN_ORDER, BIN_RULES } from '../data/binRules';
import { WasteItemBadge } from '../components/WasteItemBadge';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { BinCategory } from '../types/contracts';

export function Search() {
  const { language } = useAppStore();
  const t = useT(language);
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<BinCategory | 'all'>('all');
  const [trickyOnly, setTrickyOnly] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WASTE_ITEMS.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (trickyOnly && item.difficulty < 3) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q) ||
        item.prepTip.toLowerCase().includes(q) ||
        item.tags.some((tg) => tg.toLowerCase().includes(q))
      );
    });
  }, [query, catFilter, trickyOnly]);

  return (
    <section>
      <h2>{t.titles.search}</h2>
      <p className="mut">Instant lookup aligned with India SWM Rules 2016 & PMC Pune — search by name, room, or tag (e.g. <i>maggi, thermocol, battery, puja, canteen, hostel</i>).</p>

      <div className="box search-bar-box">
        <div className="search-input-wrap">
          <SearchIcon size={18} className="search-ico" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: pizza box, milk pouch, sanitary pad, charger, tissue..."
            className="search-input"
            aria-label="Search waste items"
          />
          {query && (
            <button className="clear-btn" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="filter-row">
          <button className={`chip ${catFilter === 'all' ? 'on' : ''}`} onClick={() => setCatFilter('all')}>
            {t.actions.allItems} ({WASTE_ITEMS.length})
          </button>
          {BIN_ORDER.map((c) => (
            <button
              key={c}
              className={`chip ${catFilter === c ? 'on' : ''}`}
              style={catFilter === c ? { background: BIN_RULES[c].color, borderColor: BIN_RULES[c].color } : undefined}
              onClick={() => setCatFilter(c)}
            >
              {t.bins[c]}
            </button>
          ))}
          <button className={`chip ${trickyOnly ? 'on' : ''}`} onClick={() => setTrickyOnly((v) => !v)}>
            <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {t.actions.trickyOnly}
          </button>
        </div>
      </div>

      <p className="mut" style={{ marginBottom: 12 }}>
        Showing <b>{results.length}</b> of {WASTE_ITEMS.length} Indian waste items
      </p>

      {results.length === 0 ? (
        <div className="box" style={{ textAlign: 'center', padding: 28 }}>
          <h3>No exact match found</h3>
          <p className="mut">Try searching a simpler keyword (e.g. "plastic", "paper", "oil", "glass") or use the <b>Scan</b> tab!</p>
        </div>
      ) : (
        <div className="enc-grid">
          {results.map((item) => {
            const rule = BIN_RULES[item.category];
            return (
              <article
                className="box enc-card"
                key={item.id}
                style={{ borderTop: `5px solid ${rule.color}` }}
              >
                <div className="enc-head">
                  <WasteItemBadge emoji={item.emoji} category={item.category} size="sm" />
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0 }}>{item.name}</h3>
                    <span className="bin-pill" style={{ background: rule.color }}>
                      {t.bins[item.category]}
                    </span>
                    {item.difficulty === 3 && <span className="tricky-pill">Tricky</span>}
                  </div>
                </div>
                <p className="mut" style={{ margin: '10px 0 6px' }}>{item.explanation}</p>
                <p className="prep-line"><b>Prep:</b> {item.prepTip}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
