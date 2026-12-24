import type { PlantState } from './api';

export const STATE_LABEL: Record<PlantState, string> = {
  sprout: '新芽',
  bud: '含苞',
  bloom: '盛放',
  thirsty: '缺水',
  dormant: '休眠',
};

export const STATE_HINT: Record<PlantState, string> = {
  sprout: '刚认识',
  bud: '等 TA 回复',
  bloom: '往来很稳',
  thirsty: 'TA 的消息还没回',
  dormant: '很久没联系',
};

export const STATES: PlantState[] = ['sprout', 'bud', 'bloom', 'thirsty', 'dormant'];

const POT_COLORS = ['terracotta', 'pink', 'blue'] as const;
export type PotColor = typeof POT_COLORS[number];
/** Stable pot colour per person, so pots don't change when states do. */
export const potFor = (id: number): PotColor => POT_COLORS[id % POT_COLORS.length];
