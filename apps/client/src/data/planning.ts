import type { MockTrip } from './mock-trip';

export function getTripDurationDays(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
  return Math.floor((end - start) / 86_400_000) + 1;
}

type SegmentLike = { id: string; fromPlaceId: string };

export function getOrderedTravelSegments<T extends SegmentLike>(day: {
  places: ReadonlyArray<{ id: string }>;
  travelSegments: ReadonlyArray<T>;
}): T[] {
  const placeIds = new Set(day.places.map((place) => place.id));
  const segmentsByFrom = new Map<string, T[]>();
  day.travelSegments.forEach((segment) => {
    const current = segmentsByFrom.get(segment.fromPlaceId) ?? [];
    current.push(segment);
    segmentsByFrom.set(segment.fromPlaceId, current);
  });

  const ordered = day.travelSegments.filter((segment) => !placeIds.has(segment.fromPlaceId));
  day.places.forEach((place) => ordered.push(...(segmentsByFrom.get(place.id) ?? [])));
  return ordered;
}

export function countConfirmedPlaces(trip: MockTrip): number {
  return trip.dayPlans.reduce(
    (total, day) => total + day.places.filter((place) => place.status === 'confirmed').length,
    0,
  );
}

export function getTaskProgress(tasks: ReadonlyArray<{ completed: boolean }>) {
  const completed = tasks.filter((task) => task.completed).length;
  return {
    completed,
    total: tasks.length,
    percentage: tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100),
  };
}

/**
 * 以分为单位均分费用。余数从参与者列表前方开始分配，保证总和不丢分。
 */
export function splitExpenseEvenly(amountCents: number, participantIds: readonly string[]) {
  if (!Number.isInteger(amountCents) || amountCents < 0) throw new Error('费用必须是非负整数分');
  if (participantIds.length === 0) throw new Error('至少需要一位参与者');

  const base = Math.floor(amountCents / participantIds.length);
  const remainder = amountCents % participantIds.length;
  return Object.fromEntries(
    participantIds.map((id, index) => [id, base + (index < remainder ? 1 : 0)]),
  );
}
