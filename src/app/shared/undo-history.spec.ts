import { UndoHistory } from './undo-history';

describe('UndoHistory', () => {
  it('should undo and redo the pushed states in order', () => {
    const history = new UndoHistory<readonly string[]>(['a']);
    history.push(['a', 'b']);
    history.push(['b']);

    history.undo();
    expect(history.present()).toEqual(['a', 'b']);
    history.undo();
    expect(history.present()).toEqual(['a']);
    expect(history.canUndo()).toBe(false);
    expect(history.changed()).toBe(false);

    history.redo();
    history.redo();
    expect(history.present()).toEqual(['b']);
    expect(history.canRedo()).toBe(false);
    expect(history.changed()).toBe(true);
  });

  it('should drop the redo states when something new is pushed', () => {
    const history = new UndoHistory(1);
    history.push(2);
    history.undo();
    history.push(3);

    expect(history.canRedo()).toBe(false);
    history.undo();
    expect(history.present()).toBe(1);
  });
});
