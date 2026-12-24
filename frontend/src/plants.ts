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
