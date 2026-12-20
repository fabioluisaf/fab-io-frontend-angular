import { addDays, addMonths, daysBetween } from '../../shared/iso-date';

const MAX_SLOTS = 12;

export interface PeriodStep {
  shift(period: string, slots: number): string;
  slotsBetween(from: string, to: string): number;
}

export interface PeriodTrack {
  step: PeriodStep;
  anchor: string;
  position: number;
  goal: number;
  skippedSlots: number;
}

export function daySteps(days: number): PeriodStep {
  return {
    shift: (period, slots) => addDays(period, slots * days),
    slotsBetween: (from, to) => daysBetween(from, to) / days,
  };
}

export const MONTH_STEP: PeriodStep = {
  shift: addMonths,
  slotsBetween: (from, to) => monthIndex(to) - monthIndex(from),
};

export const YEAR_STEP: PeriodStep = {
  shift: (year, slots) => String(Number(year) + slots),
  slotsBetween: (from, to) => Number(to) - Number(from),
};

export function stillAt(period: string, step: PeriodStep): PeriodTrack {
  return { step, anchor: period, position: 0, goal: 0, skippedSlots: 0 };
}

export function headTo(track: PeriodTrack, period: string): PeriodTrack {
  const { step } = track;
  const center = Math.round(track.position);
  const anchor = periodAt(track, center);
  const distance = step.slotsBetween(anchor, period);
  const goal = Math.sign(distance) * Math.min(MAX_SLOTS, Math.abs(distance));
  return { step, anchor, position: track.position - center, goal, skippedSlots: distance - goal };
}

export function periodAt({ step, anchor, goal, skippedSlots }: PeriodTrack, slot: number): string {
  const isPastMiddle = slot * Math.sign(goal) > Math.abs(goal) / 2;
  return step.shift(anchor, isPastMiddle ? slot + skippedSlots : slot);
}

function monthIndex(month: string): number {
  const [year, number] = month.split('-').map(Number);
  return year * 12 + number;
}
