import { RoutineStep, Stretch } from '../stretch';
import { listEntries, moveEntry, withGoal } from './list-entries';

const POMBO: Stretch = {
  code: 'pombo',
  area: 'GLUTEOS',
  name: 'Pombo',
  description: 'x',
  measure: 'time',
  sides: 'each',
  target: 30,
  customized: false,
  customPhoto: false,
  imageUrl: null,
};

const STEP: RoutineStep = {
  stretch: POMBO,
  measure: 'time',
  sides: 'each',
  target: 30,
  customTarget: false,
};

describe('list entries', () => {
  it('should move an entry keeping where it came from', () => {
    const entries = listEntries([STEP, STEP, STEP]);

    const moved = moveEntry(entries, 0, 2);

    expect(moved.map(({ origin }) => origin)).toEqual([1, 2, 0]);
    expect(moveEntry(entries, 0, 3)).toBe(entries);
  });

  it('should apply a routine goal or go back to the catalog', () => {
    const custom = withGoal(STEP, { measure: 'reps', sides: 'both', target: 8 });
    expect(custom).toEqual({
      ...STEP,
      measure: 'reps',
      sides: 'both',
      target: 8,
      customTarget: true,
    });

    expect(withGoal(custom, null)).toEqual(STEP);
  });
});
