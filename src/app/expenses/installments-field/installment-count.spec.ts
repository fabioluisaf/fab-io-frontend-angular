import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InstallmentCount } from './installment-count';
import { installmentPlan } from './installment-plan';

describe('InstallmentCount', () => {
  function render() {
    const plan = TestBed.runInInjectionContext(() => installmentPlan(signal(30000), signal(true)));
    const fixture = TestBed.createComponent(InstallmentCount);
    fixture.componentRef.setInput('plan', plan);
    fixture.detectChanges();
    const wheel = fixture.nativeElement.querySelector('[role="spinbutton"]') as HTMLElement;
    return { plan, fixture, wheel };
  }

  function press(wheel: HTMLElement, key: string): void {
    wheel.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  }

  it('should start at one time and change with the arrow keys within the limits', () => {
    const { plan, fixture, wheel } = render();
    expect(wheel.getAttribute('aria-valuenow')).toBe('1');
    expect(wheel.getAttribute('aria-valuetext')).toBe('1 vez');

    press(wheel, 'ArrowUp');
    expect(plan.count()).toBe(1);

    press(wheel, 'ArrowDown');
    press(wheel, 'ArrowDown');
    fixture.detectChanges();
    expect(plan.count()).toBe(3);
    expect(wheel.getAttribute('aria-valuetext')).toBe('3 vezes');
    expect(fixture.nativeElement.textContent).toContain('vezes');

    press(wheel, 'End');
    expect(plan.count()).toBe(48);
  });

  it('should pick the number that was clicked', () => {
    const { plan, fixture } = render();

    fixture.nativeElement.querySelectorAll('.wheel-item')[11].click();
    fixture.detectChanges();

    expect(plan.count()).toBe(12);
    expect(fixture.nativeElement.querySelector('.wheel-item.selected')?.textContent?.trim()).toBe(
      '12',
    );
  });
  it('should move one installment per mouse wheel notch', () => {
    const { plan, wheel } = render();

    wheel.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    expect(plan.count()).toBe(2);

    wheel.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    expect(plan.count()).toBe(3);

    wheel.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true }));
    expect(plan.count()).toBe(2);
  });

  it('should add up small trackpad deltas before moving one installment', () => {
    const { plan, wheel } = render();

    wheel.dispatchEvent(new WheelEvent('wheel', { deltaY: 15, cancelable: true }));
    wheel.dispatchEvent(new WheelEvent('wheel', { deltaY: 15, cancelable: true }));
    expect(plan.count()).toBe(1);

    wheel.dispatchEvent(new WheelEvent('wheel', { deltaY: 15, cancelable: true }));
    expect(plan.count()).toBe(2);
  });
});
