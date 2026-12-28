import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { pageRect, pageZoom } from '../../../utils/pageZoom';

/** Charts of the Admin Dashboard, drawn as SVG from real values. */

export interface Series {
  name: string;
  color: string;
  values: number[];
}

/** Width of an element in pixels, so text in a chart keeps its size on every screen. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useLayoutEffect(() => {
    if (!ref.current) return;
    setWidth(ref.current.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Round axis steps from 0 to at least `max`. */
function ticksFor(max: number): number[] {
  const rough = Math.max(max, 4) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((size) => size >= rough)!;
  const whole = Math.max(1, Math.ceil(step));
  return Array.from({ length: Math.ceil(Math.max(max, 1) / whole) + 1 }, (_, i) => i * whole);
}

const HEIGHT = 240;
const TOP = 12;
const BOTTOM = 28;
const LEFT = 40;

interface PlotProps {
  /** What the chart shows, for screen readers. */
  label: string;
  labels: string[];
  series: Series[];
  kind: 'line' | 'bar';
  /** Extra lines in the tooltip of a point. */
  details?: (index: number) => string[];
}

/** Lines or bars over time with one axis, a tooltip, and a table for screen readers. */
export function TimeChart({ label, labels, series, kind, details }: PlotProps) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const count = labels.length;
  const ticks = ticksFor(Math.max(0, ...series.flatMap((item) => item.values)));
  const top = ticks[ticks.length - 1];
  const inner = Math.max(40, width - LEFT - 14);
  const band = inner / Math.max(1, count);
  const x = (index: number) =>
    kind === 'bar' || count === 1
      ? LEFT + band * (index + 0.5)
      : LEFT + (inner * index) / (count - 1);
  const y = (value: number) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - value / top);
  const every = Math.ceil(count / Math.max(1, Math.floor(inner / 58)));
  const barWidth = Math.min(26, (band * 0.64) / series.length);
  // A different period draws the chart again.
  const drawing = `${labels[0]}-${labels[count - 1]}-${count}`;
  const index = active !== null && active < count ? active : null;

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const at = event.clientX / pageZoom() - pageRect(event.currentTarget).left - LEFT;
    const position = kind === 'bar' || count === 1 ? at / band - 0.5 : (at / inner) * (count - 1);
    setActive(Math.min(count - 1, Math.max(0, Math.round(position))));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(count - 1, Math.max(0, (current ?? -step) + step)));
  };

  if (!count) return <p className="empty">Choose a start date that is before the end date.</p>;
  return (
    <div className="a-chart" ref={ref}>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`${label}. Use the arrow keys to read the values.`}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="a-grid" x1={LEFT} x2={LEFT + inner} y1={y(tick)} y2={y(tick)} />
            <text className="a-axis" x={LEFT - 8} y={y(tick) + 4} textAnchor="end">
              {tick.toLocaleString()}
            </text>
          </g>
        ))}
        {labels.map(
          (text, i) =>
            i % every === 0 && (
              <text key={i} className="a-axis" x={x(i)} y={HEIGHT - 8} textAnchor="middle">
                {text}
              </text>
            ),
        )}
        {index !== null && kind === 'line' && (
          <line className="a-cross" x1={x(index)} x2={x(index)} y1={TOP} y2={y(0)} />
        )}
        {series.map((item, s) =>
          kind === 'bar' ? (
            item.values.map((value, i) => {
              const left = x(i) + (s - series.length / 2) * (barWidth + 2) + 1;
              const height = y(0) - y(value);
              const round = Math.min(4, height, barWidth / 2);
              return (
                <path
                  key={`${item.name}-${i}-${drawing}`}
                  className="draw-bar"
                  style={{ transformOrigin: `0 ${y(0)}px`, animationDelay: `${i * 25}ms` }}
                  fill={item.color}
                  opacity={index === null || index === i ? 1 : 0.45}
                  d={`M${left} ${y(0)}v${round - height}q0 ${-round} ${round} ${-round}h${barWidth - 2 * round}q${round} 0 ${round} ${round}v${height - round}z`}
                />
              );
            })
          ) : (
            <g key={`${item.name}-${drawing}`}>
              <path
                className="draw-area"
                fill={item.color}
                fillOpacity="0.1"
                d={`M${x(0)} ${y(0)}${item.values.map((value, i) => `L${x(i)} ${y(value)}`).join('')}L${x(count - 1)} ${y(0)}Z`}
              />
              <path
                className="draw"
                pathLength="1"
                fill="none"
                stroke={item.color}
                strokeWidth="2"
                strokeLinejoin="round"
                d={item.values.map((value, i) => `${i ? 'L' : 'M'}${x(i)} ${y(value)}`).join('')}
              />
              {item.values.map(
                (value, i) =>
                  (count <= 14 || i === index) && (
                    <circle
                      key={i}
                      className="a-dot draw-dot"
                      cx={x(i)}
                      cy={y(value)}
                      r={i === index ? 6 : 4.5}
                      fill={item.color}
                    />
                  ),
              )}
            </g>
          ),
        )}
      </svg>
      {index !== null && (
        <div
          className="a-tip"
          role="status"
          style={x(index) > width / 2 ? { right: width - x(index) + 12 } : { left: x(index) + 12 }}
        >
          <b>{labels[index]}</b>
          {series.map((item) => (
            <span key={item.name}>
              <i style={{ background: item.color }} />
              {item.name} <strong>{item.values[index].toLocaleString()}</strong>
            </span>
          ))}
          {details?.(index).map((line) => (
            <small key={line}>{line}</small>
          ))}
        </div>
      )}
      <table className="a-sr">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Period</th>
            {series.map((item) => (
              <th key={item.name}>{item.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((text, i) => (
            <tr key={i}>
              <th>{text}</th>
              {series.map((item) => (
                <td key={item.name}>{item.values[i]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Legend = ({ series }: { series: Pick<Series, 'name' | 'color'>[] }) => (
  <ul className="a-legend">
    {series.map((item) => (
      <li key={item.name}>
        <i style={{ background: item.color }} /> {item.name}
      </li>
    ))}
  </ul>
);

export interface Slice {
  label: string;
  value: number;
  color: string;
}

/** Shares of a whole, with every value written next to it. */
export function Donut(props: { slices: Slice[]; value: string; caption: string }) {
  const total = props.slices.reduce((sum, slice) => sum + slice.value, 0);
  const share = (value: number) => (total ? (value / total) * 100 : 0);
  const shown = props.slices.filter((slice) => slice.value > 0);
  const gap = shown.length > 1 ? 0.8 : 0;
  let start = 0;
  return (
    <div className="a-donut-row">
      <div className="a-donut">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="49" fill="none" stroke="var(--line)" strokeWidth="15" />
          {shown.map((slice) => {
            const size = share(slice.value);
            const offset = -start;
            start += size;
            return (
              <circle
                key={slice.label}
                cx="60"
                cy="60"
                r="49"
                fill="none"
                stroke={slice.color}
                strokeWidth="15"
                pathLength="100"
                strokeDasharray={`${Math.max(0.4, size - gap)} 100`}
                strokeDashoffset={offset}
                transform="rotate(-90 60 60)"
              >
                <title>{`${slice.label}: ${slice.value} (${Math.round(size)}%)`}</title>
              </circle>
            );
          })}
        </svg>
        <span>
          <b>{props.value}</b>
          <small>{props.caption}</small>
        </span>
      </div>
      <ul className="a-slices">
        {props.slices.map((slice) => (
          <li key={slice.label}>
            <i style={{ background: slice.color }} />
            <span>{slice.label}</span>
            <b>{slice.value.toLocaleString()}</b>
            <small>{Math.round(share(slice.value))}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal bars for comparing named things. */
export function BarList({
  bars,
  color,
}: {
  bars: [label: string, value: number][];
  color: string;
}) {
  const most = Math.max(1, ...bars.map(([, value]) => value));
  if (!bars.length) return <p className="empty">Nothing to show for this period.</p>;
  return (
    <ul className="a-bars">
      {bars.map(([label, value]) => (
        <li key={label}>
          <span>{label}</span>
          <i>
            <s style={{ width: `${(value / most) * 100}%`, background: color }} />
          </i>
          <b>{value}</b>
        </li>
      ))}
    </ul>
  );
}
