import type { PlantState } from '../api';

interface Props {
  state: PlantState;
  petal?: string;
  size?: number;
}

const stroke = { stroke: '#111111', strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Sticker-style plant. Its shape comes only from the rhythm of exchanges. */
export default function Plant({ state, petal = '#FFB5C8', size = 110 }: Props) {
  return (
    <svg width={size} height={size * 170 / 110} viewBox="0 0 110 170" aria-hidden="true" {...stroke}>
      {state === 'bloom' && (
        <>
          <path d="M55 170 V70" fill="none" />
          <path d="M55 130 C30 130 22 110 26 100 C44 100 55 112 55 130 Z" fill="#6CCB8C" />
          <path d="M55 110 C80 110 88 90 84 80 C66 80 55 92 55 110 Z" fill="#6CCB8C" />
          {[[55, 30], [78, 46], [70, 70], [40, 70], [32, 46]].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="14" fill={petal} />
          ))}
          <circle cx="55" cy="52" r="12" fill="#FFD166" />
        </>
      )}
      {state === 'bud' && (
        <>
          <path d="M55 170 V80" fill="none" />
          <path d="M55 136 C30 136 22 116 26 106 C44 106 55 118 55 136 Z" fill="#6CCB8C" />
          <path d="M55 80 C38 70 40 46 55 36 C70 46 72 70 55 80 Z" fill={petal} />
        </>
      )}
      {state === 'sprout' && (
        <>
          <path d="M55 170 V128" fill="none" />
          <path d="M55 132 C34 132 26 116 30 106 C46 108 55 118 55 132 Z" fill="#9BE3B0" />
          <path d="M55 132 C76 132 84 116 80 106 C64 108 55 118 55 132 Z" fill="#9BE3B0" />
        </>
      )}
      {state === 'thirsty' && (
        <>
          <path d="M55 170 C55 120 62 92 86 86" fill="none" />
          <path d="M56 142 C36 148 24 138 22 128 C38 124 52 130 56 142 Z" fill="#C9D27A" />
          <path d="M86 86 C76 96 78 114 88 118 C98 110 98 94 86 86 Z" fill={petal} />
          <path d="M24 60 q-6 10 0 14 q6 -4 0 -14 z" fill="#5FB8F0" />
          <path d="M40 40 q-6 10 0 14 q6 -4 0 -14 z" fill="#5FB8F0" />
        </>
      )}
      {state === 'dormant' && (
        <>
          <path d="M55 170 V104" fill="none" />
          <path d="M55 132 L40 118" fill="none" />
          <text x="68" y="92" fontSize="18" stroke="none" fill="#111111" fontFamily="sans-serif">z z</text>
        </>
      )}
    </svg>
  );
}
