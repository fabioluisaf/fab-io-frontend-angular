import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { DayHeading } from './day-heading';

describe('DayHeading', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppLocale()] });
  });

  it('should show the day with a button that asks to add something on it', async () => {
    const fixture = TestBed.createComponent(DayHeading);
    fixture.componentRef.setInput('date', '2026-11-19');
    fixture.componentRef.setInput('headingId', 'dia-titulo');
    fixture.componentRef.setInput('addLabel', 'Novo gasto');
    const add = vi.fn();
    fixture.componentInstance.add.subscribe(add);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    const heading = element.querySelector('h3')!;
    expect(heading.id).toBe('dia-titulo');
    expect(heading.textContent?.trim()).toBe('19 de nov de 2026 — Quinta-feira');
    const button = element.querySelector<HTMLButtonElement>('.add')!;
    expect(button.getAttribute('aria-label')).toBe(
      'Novo gasto em 19 de nov de 2026 — Quinta-feira',
    );

    button.click();
    expect(add).toHaveBeenCalledOnce();
  });
});
