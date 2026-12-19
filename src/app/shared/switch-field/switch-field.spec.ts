import { TestBed } from '@angular/core/testing';
import { SwitchField } from './switch-field';

describe('SwitchField', () => {
  it('should show only the current state and follow the clicks', async () => {
    const fixture = TestBed.createComponent(SwitchField);
    fixture.componentRef.setInput('label', 'Gasto realizado');
    fixture.componentRef.setInput('offLabel', 'Planejado');
    fixture.componentRef.setInput('onLabel', 'Realizado');
    fixture.componentRef.setInput('checked', true);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const state = () => element.querySelector('.state')?.textContent;
    expect(state()).toBe('Realizado');

    element.querySelector<HTMLInputElement>('[role="switch"]')!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.checked()).toBe(false);
    expect(state()).toBe('Planejado');
  });
});
