import { Goal, RoutineStep } from '../stretch';

export interface ListEntry {
  key: number;
  origin: number;
  step: RoutineStep;
}

export function listEntries(steps: readonly RoutineStep[]): ListEntry[] {
  return steps.map((step, index) => ({ key: index, origin: index, step }));
}

export function moveEntry(
  entries: readonly ListEntry[],
  from: number,
  to: number,
): readonly ListEntry[] {
  if (from === to || to < 0 || to >= entries.length) {
    return entries;
  }
  const next = [...entries];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function withGoal(step: RoutineStep, goal: Goal | null): RoutineStep {
  if (!goal) {
    const { measure, sides, target } = step.stretch;
    return { ...step, measure, sides, target, customTarget: false };
  }
  return { ...step, ...goal, customTarget: true };
}
