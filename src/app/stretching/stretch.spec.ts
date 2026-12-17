import { durationLabel, routineItems, routineSummary, stepTarget, targetLabel } from './stretch';

describe('stretch', () => {
  it('should describe the target by measure and sides', () => {
    expect(targetLabel('time', 'both', 30)).toBe('30 s');
    expect(targetLabel('time', 'each', 30)).toBe('30 s cada lado');
    expect(targetLabel('reps', 'both', 1)).toBe('1 repetição');
    expect(targetLabel('reps', 'each', 10)).toBe('10 repetições cada lado');
  });

  it('should show short durations in seconds and longer ones in minutes', () => {
    expect(durationLabel(45)).toBe('aprox. 45 s');
    expect(durationLabel(600)).toBe('aprox. 10 min');
  });

  it('should step to the next multiple and stay within the limits', () => {
    expect(stepTarget(30, 5, 1)).toBe(35);
    expect(stepTarget(32, 5, 1)).toBe(35);
    expect(stepTarget(32, 5, -1)).toBe(30);
    expect(stepTarget(5, 5, -1)).toBe(1);
    expect(stepTarget(3600, 5, 1)).toBe(3600);
  });

  it('should keep only the targets changed in the routine', () => {
    const stretch = {
      code: 'pombo',
      area: 'GLUTEOS',
      name: 'Pombo',
      description: '',
      measure: 'time' as const,
      sides: 'each' as const,
      target: 30,
      customized: false,
      customPhoto: false,
      imageUrl: null,
    };

    expect(
      routineItems({
        id: 'r',
        name: 'Noite',
        icon: null,
        coverUrl: null,
        seconds: 0,
        steps: [
          { stretch, measure: 'reps', sides: 'both', target: 8, customTarget: true },
          { stretch, measure: 'time', sides: 'each', target: 30, customTarget: false },
        ],
      }),
    ).toEqual([
      { code: 'pombo', goal: { measure: 'reps', sides: 'both', target: 8 } },
      { code: 'pombo', goal: null },
    ]);
  });

  it('should summarize the routine with the count and, when known, the duration', () => {
    const routine = { id: 'r', name: 'Noite', icon: null, coverUrl: null, seconds: 0, steps: [] };
    expect(routineSummary(routine)).toBe('0 alongamentos');
    expect(routineSummary({ ...routine, seconds: 630, steps: [{} as never] })).toBe(
      '1 alongamento · aprox. 11 min',
    );
  });
});
