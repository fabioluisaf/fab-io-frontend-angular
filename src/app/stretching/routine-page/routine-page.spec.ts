import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { RoutineProgress } from '../routine-progress';
import { Routine, RoutineStep, Stretch } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { RoutinePage } from './routine-page';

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
  seconds: 600,
  steps: [step('gato', 'Gato'), step('cobra', 'Cobra'), step('pombo', 'Pombo')],
};

describe('RoutinePage', () => {
  let restoreDialogs: () => void;

  beforeEach(() => {
    localStorage.clear();
    restoreDialogs = stubDialogs();
  });

  afterEach(() => {
    restoreDialogs();
    localStorage.clear();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  async function render() {
    const api = {
      areas: () => of([]),
      catalog: () => of([]),
      routines: () => of([ROUTINE]),
      updateRoutine: vi.fn(() => of(ROUTINE)),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StretchingApi, useValue: api }],
    });
    const fixture = TestBed.createComponent(RoutinePage);
    fixture.componentRef.setInput('id', 'r');
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...element.querySelectorAll('.steps .step-button')].map((button) =>
        button.getAttribute('aria-label')?.replace('Ver ', ''),
      );
    const pill = (label: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('.pill')].find(
        (button) => button.textContent?.trim() === label,
      )!;
    return { fixture, element, api, names, pill };
  }

  it('should show the routine name, how many stretches and about how long it takes', async () => {
    const { element } = await render();

    expect(element.querySelector('h1')?.textContent).toBe('Noite');
    expect(element.querySelector('.summary')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '3 alongamentos · cerca de 10 min',
    );
    expect(element.querySelector('.compact-title')?.textContent).toBe('Noite');
    element.remove();
  });

  it('should open each panel from the toolbar', async () => {
    const { fixture, element, pill } = await render();
    const panelSheet = () => element.querySelectorAll('dialog')[2];

    pill('Nome e foto').click();
    await fixture.whenStable();
    expect(panelSheet().getAttribute('aria-label')).toBe('Nome e foto da rotina');
    expect(element.querySelector('app-routine-details-form')).not.toBeNull();

    pill('Editar lista').click();
    await fixture.whenStable();
    expect(panelSheet().getAttribute('aria-label')).toBe('Editar lista da rotina');
    expect(element.querySelector('app-routine-list-editor')).not.toBeNull();
    element.remove();
  });

  it('should shrink the cover and show the compact bar once the toolbar sticks while scrolling', async () => {
    const { fixture, element } = await render();
    const coverBox = element.querySelector<HTMLElement>('.cover-box')!;
    const toolbar = element.querySelector<HTMLElement>('.toolbar')!;
    Object.defineProperty(coverBox, 'offsetHeight', { configurable: true, value: 200 });
    toolbar.style.top = '60px';
    toolbar.getBoundingClientRect = () => ({ top: 60 }) as DOMRect;

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 50 });
    window.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await fixture.whenStable();

    expect(element.style.getPropertyValue('--cover-progress')).toBe('0.250');
    expect(element.querySelector('.compact-bar')?.classList).toContain('visible');
    expect(element.querySelector('.compact-bar')?.getAttribute('aria-hidden')).toBe('false');

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    window.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await fixture.whenStable();

    expect(element.style.getPropertyValue('--cover-progress')).toBe('0.000');
    expect(element.querySelector('.compact-bar')?.classList).not.toContain('visible');
    element.remove();
  });

  it('should move what was done to the end and clear it', async () => {
    const { fixture, element, names } = await render();

    element.querySelectorAll('app-action-swipe')[0].dispatchEvent(new CustomEvent('noop'));
    TestBed.inject(RoutineProgress).toggle('r', 0);
    await fixture.whenStable();
    expect(names()).toEqual(['Cobra', 'Pombo', 'Gato']);

    element.querySelector<HTMLButtonElement>('.clear-done')!.click();
    await fixture.whenStable();
    expect(names()).toEqual(['Gato', 'Cobra', 'Pombo']);
    expect(element.querySelector('.clear-done')).toBeNull();
    element.remove();
  });
});
