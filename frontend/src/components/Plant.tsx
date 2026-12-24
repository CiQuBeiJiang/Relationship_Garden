import type { PlantState } from '../api';

interface Props {
  state: PlantState;
  /** Height in px of the tallest plant (bloom); the others keep their size relative to it. */
  scale?: number;
}

/**
 * Sticker-style plant. Its shape comes only from the rhythm of exchanges.
 * All images share one square canvas with the stem at bottom-centre, so they line up without per-state tweaks.
 * The box is narrower than the canvas so empty canvas edges don't push neighbours apart.
 */
export default function Plant({ state, scale = 160 }: Props) {
  const size = Math.round(scale * 512 / 497);
  return (
    <span className="relative block" style={{ width: Math.round(size * 0.62), height: size }}>
      <img src={`/illustrations/plant-${state}.png`} alt="" aria-hidden="true" draggable={false}
        style={{ width: size, height: size, maxWidth: 'none' }}
        className="absolute bottom-0 left-1/2 block -translate-x-1/2 select-none" />
    </span>
  );
}
