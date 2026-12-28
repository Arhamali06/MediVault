import { useId } from 'react';

/** Small trend line of a statistic card, drawn from real values. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const fill = useId();
  const low = Math.min(...values);
  const range = Math.max(...values) - low || 1;
  const points = values.map((value, index) => [
    (index / (values.length - 1)) * 110,
    34 - ((value - low) / range) * 26,
  ]);
  const path = points
    .map(([x, y], index) => {
      if (index === 0) return `M${x} ${y}`;
      const [px, py] = points[index - 1];
      const middle = (px + x) / 2;
      return `C${middle} ${py} ${middle} ${y} ${x} ${y}`;
    })
    .join('');
  return (
    <svg className="sp" viewBox="0 0 110 40" fill="none" aria-hidden="true">
      <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={color} stopOpacity=".28" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </linearGradient>
      <path className="draw-area" d={`${path}V40H0Z`} fill={`url(#${fill})`} />
      <path
        className="draw"
        d={path}
        pathLength="1"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
