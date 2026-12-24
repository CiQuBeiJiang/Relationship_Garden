import type { PlantState } from '../api';

// Natural heights of the cropped illustrations (px at 1x), so plants keep their
// relative sizes and all stand on the ground at the bottom of their stems.
const HEIGHT: Record<PlantState, number> = { bloom: 430, bud: 411, dormant: 367, sprout: 268, thirsty: 331 };

interface Props {
  state: PlantState;
  /** Height in px of the tallest plant (bloom); the others scale with it. */
  scale?: number;
}

/** Sticker-style plant. Its shape comes only from the rhythm of exchanges. */
export default function Plant({ state, scale = 160 }: Props) {
  const h = Math.round(HEIGHT[state] * scale / HEIGHT.bloom);
  return (
    <img src={`/illustrations/plant-${state}.png`} alt="" aria-hidden="true" draggable={false}
      style={{ height: h, width: 'auto' }} className="block select-none" />
  );
}
