import { TestBed } from '@angular/core/testing';
import { RoutineProgress } from './routine-progress';

describe('RoutineProgress', () => {
  afterEach(() => localStorage.clear());

  function create(): RoutineProgress {
    TestBed.resetTestingModule();
    return TestBed.inject(RoutineProgress);
  }

  it('should keep the order in which the stretches were done and undo them', () => {
    const progress = create();

    progress.toggle('noite', 3);
    progress.toggle('noite', 0);
    progress.toggle('manha', 1);
    expect(progress.done('noite')).toEqual([3, 0]);

    progress.toggle('noite', 3);
    expect(progress.done('noite')).toEqual([0]);
    expect(progress.done('manha')).toEqual([1]);
  });

  it('should follow the positions when a stretch leaves the routine', () => {
    const progress = create();
    progress.toggle('noite', 1);
    progress.toggle('noite', 4);
    progress.toggle('noite', 2);

    progress.removed('noite', 2);

    expect(progress.done('noite')).toEqual([1, 3]);
  });

  it('should clear one routine and remember the others after reopening the app', () => {
    const progress = create();
    progress.toggle('noite', 1);
    progress.toggle('manha', 2);

    progress.clear('noite');

    const reopened = create();
    expect(reopened.done('noite')).toEqual([]);
    expect(reopened.done('manha')).toEqual([2]);
  });
});
