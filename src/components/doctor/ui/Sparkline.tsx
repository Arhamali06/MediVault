/** Small trend line of a statistic card, drawn from real values. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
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
      <path d={`${path}V40H0Z`} fill={color} opacity=".08" />
      <path d={path} stroke={color} strokeWidth="1.6" />
    </svg>
  );
}
