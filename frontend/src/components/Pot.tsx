const COLORS = { terracotta: '#E9A27A', pink: '#FFB5C8', blue: '#B9C8FF' } as const;
export type PotColor = keyof typeof COLORS;
export const POT_COLORS = Object.keys(COLORS) as PotColor[];

/** Front-facing pot with a blank label area; the name tag sits on top of it. */
export default function Pot({ color, width = 120 }: { color: PotColor; width?: number }) {
  return (
    <svg width={width} height={width * 0.72} viewBox="0 0 120 86" aria-hidden="true"
      stroke="#111" strokeWidth="2.5" strokeLinejoin="round">
      <rect x="6" y="3" width="108" height="20" rx="6" fill={COLORS[color]} />
      <path d="M14 23 H106 L96 83 H24 Z" fill={COLORS[color]} />
    </svg>
  );
}
