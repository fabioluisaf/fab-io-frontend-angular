import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { RoutineProgress } from '../routine-progress';
import { Routine, RoutineStep, Stretch } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { RoutineListEditor } from './routine-list-editor';

const ROW_HEIGHT = 60;

function stretch(code: string, name: string): Stretch {
  return {
    code,
    area: 'COSTAS',
    name,
    description: '',
    measure: 'time',
    sides: 'both',
    target: 30,
    customized: false,
    customPhoto: false,
    imageUrl: null,
  };
}

function step(code: string, name: string): RoutineStep {
  return {
    stretch: stretch(code, name),
    measure: 'time',
    sides: 'both',
    target: 30,
    customTarget: false,
  };
}

const ROUTINE: Routine = {
  id: 'r',
  name: 'Noite',
  icon: null,
  coverUrl: null,
  seconds: 90,
  steps: [step('gato', 'Gato'), step('cobra', 'Cobra'), step('pombo', 'Pombo')],
};

describe('RoutineListEditor', () => {
  async function render() {
    const api = { updateRoutine: vi.fn(() => of(ROUTINE)) };
    const store = { routinesSaved: vi.fn() };
    const progress = { reordered: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: StretchingApi, useValue: api },
        { provide: StretchingStore, useValue: store },
        { provide: RoutineProgress, useValue: progress },
      ],
    });
    const fixture = TestBed.createComponent(RoutineListEditor);
    fixture.componentRef.setInput('routine', ROUTINE);
    const finished = vi.fn();
    fixture.componentInstance.finished.subscribe(finished);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...element.querySelectorAll('.rows > .row')].map(
        (row) => row.querySelector('.handle')?.getAttribute('aria-label')?.split(/[ ,]/)[1],
      );
    const button = (label: string) =>
      element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    const click = async (label: string) => {
      button(label).click();
      await fixture.whenStable();
    };
    const save = async () => {
      [...element.querySelectorAll<HTMLButtonElement>('.header-button')]
        .find((item) => item.textContent?.trim() === 'Salvar')!
        .click();
      await fixture.whenStable();
    };
    return { fixture, element, api, store, progress, finished, names, button, click, save };
  }

  function layOut(element: HTMLElement): void {
    element.querySelectorAll<HTMLElement>('.rows > .row').forEach((row, index) => {
      Object.defineProperty(row, 'offsetTop', { configurable: true, value: index * ROW_HEIGHT });
      Object.defineProperty(row, 'offsetHeight', { configurable: true, value: ROW_HEIGHT });
    });
  }

  function pointer(type: string, clientY: number): PointerEvent {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientY });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    return event as PointerEvent;
  }

  it('should just close when nothing changed', async () => {
    const editor = await render();

    await editor.save();

    expect(editor.api.updateRoutine).not.toHaveBeenCalled();
    expect(editor.finished).toHaveBeenCalled();
  });

  it('should move an item by dragging its handle below the next ones', async () => {
    const editor = await render();
    layOut(editor.element);
    const handle = editor.element.querySelector<HTMLElement>('.handle')!;

    handle.dispatchEvent(pointer('pointerdown', 10));
    expect(editor.element.querySelector('.rows')?.classList).toContain('sorting');
    handle.dispatchEvent(pointer('pointermove', 10 + ROW_HEIGHT * 2.1));
    handle.dispatchEvent(pointer('pointerup', 10 + ROW_HEIGHT * 2.1));
    await editor.fixture.whenStable();

    expect(editor.names()).toEqual(['Cobra', 'Pombo', 'Gato']);
    expect(editor.element.querySelector('.sorting, .dragging')).toBeNull();
  });

  it('should keep the order when the drag ends where it started', async () => {
    const editor = await render();
    layOut(editor.element);
    const handle = editor.element.querySelectorAll<HTMLElement>('.handle')[1];

    handle.dispatchEvent(pointer('pointerdown', ROW_HEIGHT + 10));
    handle.dispatchEvent(pointer('pointermove', ROW_HEIGHT + 20));
    handle.dispatchEvent(pointer('pointercancel', ROW_HEIGHT + 20));
    await editor.fixture.whenStable();

    expect(editor.names()).toEqual(['Gato', 'Cobra', 'Pombo']);
    expect(editor.button('Desfazer').disabled).toBe(true);
  });

  it('should move an item with the arrow keys', async () => {
    const editor = await render();
    const handle = editor.element.querySelector<HTMLElement>('.handle')!;

    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
    await editor.fixture.whenStable();

    expect(editor.names()).toEqual(['Cobra', 'Gato', 'Pombo']);
  });

  it('should remove an item, undo and redo', async () => {
    const editor = await render();

    await editor.click('Tirar Cobra');
    expect(editor.names()).toEqual(['Gato', 'Pombo']);

    await editor.click('Desfazer');
    expect(editor.names()).toEqual(['Gato', 'Cobra', 'Pombo']);

    await editor.click('Refazer');
    expect(editor.names()).toEqual(['Gato', 'Pombo']);
  });

  it('should save the new order, remember where each item came from and close', async () => {
    const editor = await render();

    await editor.click('Tirar Gato');
    await editor.save();

    expect(editor.api.updateRoutine).toHaveBeenCalledWith('r', {
      name: 'Noite',
      items: [
        { code: 'cobra', goal: null },
        { code: 'pombo', goal: null },
      ],
    });
    expect(editor.progress.reordered).toHaveBeenCalledWith('r', [1, 2]);
    expect(editor.store.routinesSaved).toHaveBeenCalled();
    expect(editor.finished).toHaveBeenCalled();
  });
});
