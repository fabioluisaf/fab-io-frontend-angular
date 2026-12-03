import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { RoutinesPage } from './routines-page';

describe('RoutinesPage', () => {
  const routines = signal([{ id: 'r1', name: 'Minha rotina', steps: [], seconds: 0 }]);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StretchingApi, useValue: {} },
        {
          provide: StretchingStore,
          useValue: {
            routines,
            routinesLoaded: () => true,
            routinesFailed: () => false,
            claimAutoOpen: () => true,
          },
        },
      ],
    });
  });

  async function render(nova?: string) {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RoutinesPage);
    if (nova !== undefined) {
      fixture.componentRef.setInput('nova', nova);
    }
    await fixture.whenStable();
    return { element: fixture.nativeElement as HTMLElement, navigate };
  }

  it('should open the only routine when nothing else was asked', async () => {
    const { element, navigate } = await render();

    expect(navigate).toHaveBeenCalledWith(['/alongamentos/rotinas', 'r1'], { replaceUrl: true });
    expect(element.querySelector('form')).toBeNull();
  });

  it('should show the new routine form instead of opening the only routine', async () => {
    const { element, navigate } = await render('1');

    expect(navigate).not.toHaveBeenCalled();
    expect(element.querySelector('form input')).not.toBeNull();
  });

  it('should clear the request when the form is cancelled', async () => {
    const { element, navigate } = await render('1');

    element.querySelector<HTMLButtonElement>('.new-actions .secondary-button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/alongamentos/rotinas'], { replaceUrl: true });
  });
});
