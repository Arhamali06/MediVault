import type { FileType } from '../../../data/mockData';

const COLORS: Record<FileType, { main: string; light: string }> = {
  PDF: { main: '#e5484d', light: '#fdeceb' },
  JPG: { main: '#2f6fdb', light: '#e8f0fd' },
  PNG: { main: '#2f6fdb', light: '#e8f0fd' },
  XLS: { main: '#1e9a58', light: '#e6f6ec' },
};

export function FileBadge({ type }: { type: FileType }) {
  const { main, light } = COLORS[type];
  return (
    <svg width="38" height="44" viewBox="0 0 38 44" aria-hidden="true">
      <path
        d="M6 2h18l10 10v28a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"
        fill={light}
        stroke={main}
        strokeOpacity=".4"
      />
      <path d="M24 2v10h10" fill={main} fillOpacity=".25" />
      <rect x="1" y="22" width="26" height="14" rx="3" fill={main} />
      <text x="14" y="32.5" fontSize="8.5" fontWeight="700" fill="#fff" textAnchor="middle">
        {type}
      </text>
    </svg>
  );
}
