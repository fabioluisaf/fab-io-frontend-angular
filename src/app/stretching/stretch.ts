import { SelectorOption } from '../shared/segmented-selector/segmented-selector';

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
  customPhoto: boolean;
  imageUrl: string | null;
}

export interface Goal {
  measure: Measure;
  sides: Sides;
  target: number;
}

export interface RoutineStep extends Goal {
  stretch: Stretch;
  customTarget: boolean;
}

export interface Routine {
  id: string;
  name: string;
  icon: string | null;
  coverUrl: string | null;
  seconds: number;
  steps: RoutineStep[];
}

export interface RoutineItem {
  code: string;
  goal: Goal | null;
}

export interface RoutineChanges {
  name: string;
  items: RoutineItem[];
}

export const MAX_TARGET = 3600;
export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 1000;

export const MEASURE_OPTIONS: readonly SelectorOption<Measure>[] = [
  { value: 'time', label: 'Tempo' },
  { value: 'reps', label: 'Repetições' },
];

export const SIDES_OPTIONS: readonly SelectorOption<Sides>[] = [
  { value: 'both', label: 'Completo' },
  { value: 'each', label: 'Unilateral' },
];

const DEFAULT_TARGETS: Readonly<Record<Measure, number>> = { time: 30, reps: 10 };

export function targetFor(measure: Measure, known: readonly Goal[]): number {
  return known.find((goal) => goal.measure === measure)?.target ?? DEFAULT_TARGETS[measure];
}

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
    return `aprox. ${seconds} s`;
  }
  return `aprox. ${Math.round(seconds / 60)} min`;
}

export function routineSummary(routine: Routine): string {
  const count = routine.steps.length;
  const stretches = `${count} ${count === 1 ? 'alongamento' : 'alongamentos'}`;
  return routine.seconds > 0 ? `${stretches} · ${durationLabel(routine.seconds)}` : stretches;
}

export function routineGoal(stretch: Stretch, goal: Goal): Goal | null {
  const sameAsCatalog =
    goal.measure === stretch.measure &&
    goal.sides === stretch.sides &&
    goal.target === stretch.target;
  return sameAsCatalog ? null : goal;
}

export function routineHint({ stretch }: RoutineStep): string {
  const catalog = targetLabel(stretch.measure, stretch.sides, stretch.target);
  return `No catálogo: ${catalog}. A mudança vale só para esta rotina.`;
}

export function routineItems(routine: Routine): RoutineItem[] {
  return routine.steps.map((step) => ({
    code: step.stretch.code,
    goal: step.customTarget
      ? { measure: step.measure, sides: step.sides, target: step.target }
      : null,
  }));
}

export function routineImageUrls(routines: readonly Routine[]): string[] {
  const urls = routines.flatMap((routine) => [
    routine.coverUrl,
    ...routine.steps.map((step) => step.stretch.imageUrl),
  ]);
  return [...new Set(urls.filter((url): url is string => url !== null))];
}
