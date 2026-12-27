import { Leaf, Recycle, AlertTriangle, Cpu } from 'lucide-react';
import type { BinCategory } from '../types/contracts';

const META: Record<BinCategory, { color: string; bg: string; Icon: typeof Leaf }> = {
  wet: { color: '#2e7d32', bg: '#e6f4ea', Icon: Leaf },
  dry: { color: '#1565c0', bg: '#e3f2fd', Icon: Recycle },
  hazardous: { color: '#c62828', bg: '#ffebee', Icon: AlertTriangle },
  ewaste: { color: '#6a1b9a', bg: '#f3e5f5', Icon: Cpu },
};

interface Props {
  emoji: string;
  category: BinCategory;
  revealed?: boolean;
  size?: 'lg' | 'sm';
}

export function WasteItemBadge({ emoji, category, revealed = true, size = 'lg' }: Props) {
  const { color, bg, Icon } = META[category];
  const ringColor = revealed ? color : 'var(--lime)';
  const fillBg = revealed ? bg : 'var(--soft)';

  if (size === 'sm') {
    return (
      <span
        className="item-badge-sm"
        style={{ background: fillBg, borderColor: ringColor, color }}
        aria-hidden="true"
      >
        <span>{emoji}</span>
        <span className="item-corner-ico" style={{ background: color }}>
          <Icon size={10} color="#fff" />
        </span>
      </span>
    );
  }

  return (
    <div className="item-stage" style={{ borderColor: ringColor, background: fillBg }}>
      <span className="item-glyph" role="img" aria-hidden="true">{emoji}</span>
      {revealed && (
        <span className="item-stage-tag" style={{ background: color }}>
          <Icon size={14} color="#fff" />
        </span>
      )}
    </div>
  );
}
