import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { DateField } from './date-field';
import { DateRow } from './date-row';

@Component({
  imports: [DateField, DateRow],
  template: `
    <app-date-row>
      <app-date-field label="Data" error="Informe a data." value="2026-12-01" [startOpen]="true" />
      @if (credit()) {
        <app-date-field label="Fatura" mode="month" hint="Primeira parcela." value="2026-12" />
      }
    </app-date-row>
  `,
})
class Host {
  readonly credit = signal(true);
}

describe('DateRow', () => {
  let fixture: ComponentFixture<Host>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideAppLocale()] });
    fixture = TestBed.createComponent(Host);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  function fields(): HTMLElement[] {
    return [...element.querySelectorAll<HTMLElement>('app-date-field')];
  }

  function openPanels(): (string | null)[] {
    return [...element.querySelectorAll('.panel')].map((panel) => panel.getAttribute('aria-label'));
  }

  async function toggle(index: number): Promise<void> {
    fields()[index].querySelector<HTMLButtonElement>('.trigger')!.click();
    await fixture.whenStable();
  }

  it('should keep only one calendar open at a time', async () => {
    expect(openPanels()).toEqual(['Data']);

    await toggle(1);
    expect(openPanels()).toEqual(['Fatura']);

    await toggle(0);
    expect(openPanels()).toEqual(['Data']);

    await toggle(0);
    expect(openPanels()).toEqual([]);
  });

  it('should tell each field its place, giving the whole row to a single one', async () => {
    expect(fields().map((field) => field.className)).toEqual(['first', 'last']);

    fixture.componentInstance.credit.set(false);
    await fixture.whenStable();
    expect(fields().map((field) => field.className)).toEqual(['single']);

    fixture.componentInstance.credit.set(true);
    await fixture.whenStable();
    expect(fields().map((field) => field.className)).toEqual(['first', 'last']);
  });

  it('should describe each field with its own message', () => {
    const messages = fields().map((field) => {
      const trigger = field.querySelector('.trigger')!;
      const note = field.querySelector('.field-error, .field-hint')!;
      expect(trigger.getAttribute('aria-describedby')).toBe(note.id);
      return [trigger.getAttribute('aria-invalid'), note.textContent];
    });

    expect(messages).toEqual([
      ['true', 'Informe a data.'],
      [null, 'Primeira parcela.'],
    ]);
  });
});
