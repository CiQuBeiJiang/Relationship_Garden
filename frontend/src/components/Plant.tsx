import type { PlantState } from '../api';

// Display heights relative to bloom, so the plants keep sensible relative sizes.
const HEIGHT: Record<PlantState, number> = { bloom: 430, bud: 411, dormant: 380, sprout: 268, thirsty: 331 };
// Where the stem sits across each cropped image (0.5 = centre); used to stand the stem in the middle.
const STEM_X: Record<PlantState, number> = { bloom: 0.5, bud: 0.5, dormant: 0.37, sprout: 0.5, thirsty: 0.32 };

interface Props {
  state: PlantState;
  /** Height in px of the tallest plant (bloom); the others scale with it. */
  scale?: number;
}

/** Sticker-style plant. Its shape comes only from the rhythm of exchanges. */
export default function Plant({ state, scale = 160 }: Props) {
  const h = Math.round(HEIGHT[state] * scale / HEIGHT.bloom);
  const shift = `${Math.round((0.5 - STEM_X[state]) * 100)}%`;
  return (
    <img src={`/illustrations/plant-${state}.png`} alt="" aria-hidden="true" draggable={false}
      style={{ height: h, width: 'auto', transform: `translateX(${shift})` }} className="block select-none" />
  );
}
