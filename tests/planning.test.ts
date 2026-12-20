import { describe, expect, it } from 'vitest';

import { mockTrip } from '../apps/client/src/data/mock-trip';
import {
  countConfirmedPlaces,
  getOrderedTravelSegments,
  getTaskProgress,
  getTripDurationDays,
  splitExpenseEvenly,
} from '../apps/client/src/data/planning';

describe('旅行规划纯函数', () => {
  it('按起止日期计算包含首尾两天的旅行长度', () => {
    expect(getTripDurationDays('2027-01-18', '2027-01-27')).toBe(10);
    expect(getTripDurationDays('2027-01-27', '2027-01-18')).toBe(0);
  });

  it('把住宿出发的交通段排在第一站之前，再按地点顺序排列', () => {
    const day = mockTrip.dayPlans[0];
    const segments = getOrderedTravelSegments(day);

    expect(segments.map((segment) => segment.id)).toEqual([
      'segment-1',
      'segment-2',
      'segment-3',
    ]);
    expect(segments[0]?.fromPlaceId).toBe('hotel-kyoto');
    expect(segments[1]?.fromPlaceId).toBe('fushimi-inari');
  });

  it('统计所有天计划中已确认的地点', () => {
    expect(countConfirmedPlaces(mockTrip)).toBe(2);
  });

  it('保留来源未知的交通段，避免导入数据时静默丢失', () => {
    const day = {
      ...mockTrip.dayPlans[0],
      travelSegments: [
        ...mockTrip.dayPlans[0].travelSegments,
        {
          id: 'segment-unknown',
          fromPlaceId: 'airport',
          toPlaceId: 'fushimi-inari',
          mode: 'train' as const,
          durationMinutes: 45,
          summary: '机场快线',
          status: 'confirmed' as const,
        },
      ],
    };

    expect(getOrderedTravelSegments(day).map((segment) => segment.id)).toContain('segment-unknown');
  });

  it('计算准备事项进度，并在空列表时返回零', () => {
    expect(getTaskProgress(mockTrip.tasks)).toEqual({ completed: 1, total: 4, percentage: 25 });
    expect(getTaskProgress([])).toEqual({ completed: 0, total: 0, percentage: 0 });
  });

  it('均分 AA 费用时保留每一分钱', () => {
    const split = splitExpenseEvenly(1000, ['you', 'lin', 'ze']);
    expect(split).toEqual({ you: 334, lin: 333, ze: 333 });
    expect(Object.values(split).reduce((sum, value) => sum + value, 0)).toBe(1000);
  });
});
