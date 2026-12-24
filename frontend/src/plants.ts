import type { PlantState } from './api';

export const STATE_LABEL: Record<PlantState, string> = {
  sprout: '新芽',
  bud: '含苞',
  bloom: '盛放',
  thirsty: '缺水',
  dormant: '休眠',
};

const PETALS = ['#FFB5C8', '#B9C8FF', '#FF8FAB', '#FFD166', '#A8E6CF'];
export const petalFor = (id: number) => PETALS[id % PETALS.length];
