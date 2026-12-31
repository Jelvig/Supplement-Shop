import { categoryById, type CategoryId } from '../schema/constants';

/** Powders come in wide tubs, everything else in pill bottles. */
const TUB: CategoryId[] = ['muscle', 'endurance'];

/** A product container in the aisle's color. Light comes from the left. */
export function Jar({ aisle, name, className = '' }: { aisle: CategoryId; name?: string; className?: string }) {
  const { color } = categoryById(aisle);
  const tub = TUB.includes(aisle);
  const [x, w, top] = tub ? [18, 124, 50] : [34, 92, 58];
  const words = name?.split(' ') ?? [];
  const longest = Math.max(...words.map((word) => word.length), 1);
  // Fit both the widest word and the number of lines inside the label.
  const size = Math.min(19, (w - 14) / (longest * 0.6), 58 / (words.length * 1.08));
  return (
    <svg viewBox="0 0 160 190" className={`jar ${className}`} aria-hidden>
      <ellipse cx="86" cy="180" rx={w / 2 + 8} ry="7" fill="#000" opacity=".28" />
      {/* lid */}
      <rect x={x + (tub ? 4 : 10)} y={top - 32} width={w - (tub ? 8 : 20)} height="28" rx="4" fill="#1b1b1b" />
      <rect x={x + (tub ? 10 : 16)} y={top - 32} width="7" height="28" fill="#fff" opacity=".22" />
      {!tub && <rect x={x + 14} y={top - 5} width={w - 28} height="10" fill="#dcdcd6" />}
      {/* body */}
      <rect x={x} y={top - (tub ? 4 : 0)} width={w} height={182 - top + (tub ? 4 : 0)} rx={tub ? 9 : 14} fill="#f6f6f2" />
      {/* label */}
      <rect x={x} y={top + 24} width={w} height="86" fill={color} />
      <rect x={x} y={top + 24} width={w} height="7" fill="#1b1b1b" />
      <rect x={x + 5} y={top + 38} width={w - 10} height="66" fill="#fff" />
      {name ? (
        <text x={x + w / 2} textAnchor="middle" fill="#141414" fontSize={size} fontWeight="850" style={{ fontStretch: '80%' }}>
          {words.map((word, i) => (
            <tspan key={i} x={x + w / 2} y={top + 71 + size * 0.36 + (i - (words.length - 1) / 2) * size * 1.08}>
              {word}
            </tspan>
          ))}
        </text>
      ) : (
        <g fill="#141414">
          <rect x={x + 13} y={top + 47} width={w - 26} height="8" />
          <rect x={x + 13} y={top + 62} width={w - 26} height="3" />
          <rect x={x + 13} y={top + 71} width={w - 40} height="3" />
          <rect x={x + 13} y={top + 80} width={w - 34} height="3" />
        </g>
      )}
      {/* shade on the right edge */}
      <path d={`M${x + w - 16} ${top}h2a14 14 0 0 1 14 14V168a14 14 0 0 1 -14 14h-2z`} fill="#000" opacity=".16" />
    </svg>
  );
}
