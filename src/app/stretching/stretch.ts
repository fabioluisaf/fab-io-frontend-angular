export type Measure = 'time' | 'reps';
export type Sides = 'both' | 'each';

export interface BodyArea {
  code: string;
  name: string;
}

export interface StretchDetails {
  name: string;
  description: string;
  measure: Measure;
  sides: Sides;
  target: number;
}

export interface Stretch extends StretchDetails {
  code: string;
  area: string;
  customized: boolean;
  imageUrl: string | null;
}

export interface RoutineStep {
  stretch: Stretch;
  target: number;
  customTarget: boolean;
}

export interface Routine {
  id: string;
  name: string;
  seconds: number;
  steps: RoutineStep[];
}

export interface RoutineItem {
  code: string;
  target: number | null;
}

export interface RoutineChanges {
  name: string;
  items: RoutineItem[];
}

export const MAX_TARGET = 3600;

export function targetStep(measure: Measure): number {
  return measure === 'time' ? 5 : 1;
}

export function stepTarget(current: number, step: number, direction: 1 | -1): number {
  const next =
    direction > 0
      ? Math.floor(current / step) * step + step
      : Math.ceil(current / step) * step - step;
  return Math.min(MAX_TARGET, Math.max(1, next));
}

export function sidesLabel(sides: Sides): string {
  return sides === 'each' ? 'Unilateral' : 'Completo';
}

export function targetLabel(measure: Measure, sides: Sides, target: number): string {
  const amount =
    measure === 'time' ? `${target} s` : `${target} ${target === 1 ? 'repetição' : 'repetições'}`;
  return sides === 'each' ? `${amount} cada lado` : amount;
}

export function durationLabel(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} s`;
  }
  return `${Math.round(seconds / 60)} min`;
}

export function routineItems(routine: Routine): RoutineItem[] {
  return routine.steps.map((step) => ({
    code: step.stretch.code,
    target: step.customTarget ? step.target : null,
  }));
}
