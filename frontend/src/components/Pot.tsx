import type { PotColor } from '../plants';

/** Front-facing pot (423×270 image) with the name written on its blank label. */
export default function Pot({ color, name, selected, width = 116 }: { color: PotColor; name: string; selected?: boolean; width?: number }) {
  return (
    <span className="relative block" style={{ width, height: width * 270 / 423 }}>
      <img src={`/illustrations/pot-${color}.png`} alt="" aria-hidden="true" draggable={false} className="block h-full w-full select-none" />
      <span className={`absolute left-[24%] right-[24%] top-[47%] flex h-[25%] items-center justify-center overflow-hidden rounded-md font-display text-[15px] leading-none ${selected ? 'bg-ink text-white' : ''}`}>
        <span className="truncate px-1">{name}</span>
      </span>
    </span>
  );
}
