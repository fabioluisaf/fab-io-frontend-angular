import { addDays, daysBetween } from '../../shared/iso-date';

const MAX_SLOTS = 12;

export interface PeriodTrack {
  days: number;
  anchor: string;
  position: number;
  goal: number;
  skippedSlots: number;
}

export function stillAt(period: string, days: number): PeriodTrack {
  return { days, anchor: period, position: 0, goal: 0, skippedSlots: 0 };
}

export function headTo(track: PeriodTrack, period: string): PeriodTrack {
  const { days } = track;
  const center = Math.round(track.position);
  const anchor = periodAt(track, center);
  const distance = daysBetween(anchor, period) / days;
  const goal = Math.sign(distance) * Math.min(MAX_SLOTS, Math.abs(distance));
  return { days, anchor, position: track.position - center, goal, skippedSlots: distance - goal };
}

export function periodAt({ days, anchor, goal, skippedSlots }: PeriodTrack, slot: number): string {
  const isPastMiddle = slot * Math.sign(goal) > Math.abs(goal) / 2;
  return addDays(anchor, (isPastMiddle ? slot + skippedSlots : slot) * days);
}
