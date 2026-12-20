import { addDays, daysBetween } from '../../shared/iso-date';

const MAX_SLOTS = 12;

export interface DeckTrack {
  anchor: string;
  position: number;
  goal: number;
  skippedDays: number;
}

export function stillAt(date: string): DeckTrack {
  return { anchor: date, position: 0, goal: 0, skippedDays: 0 };
}

export function headTo(track: DeckTrack, date: string): DeckTrack {
  const center = Math.round(track.position);
  const anchor = dateAt(track, center);
  const distance = daysBetween(anchor, date);
  const goal = Math.sign(distance) * Math.min(MAX_SLOTS, Math.abs(distance));
  return { anchor, position: track.position - center, goal, skippedDays: distance - goal };
}

export function dateAt({ anchor, goal, skippedDays }: DeckTrack, slot: number): string {
  const isPastMiddle = slot * Math.sign(goal) > Math.abs(goal) / 2;
  return addDays(anchor, isPastMiddle ? slot + skippedDays : slot);
}
