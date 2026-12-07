import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InstallmentCount } from './installment-count';
import { installmentPlan } from './installment-plan';

describe('InstallmentCount', () => {
  function render(count = 1) {
    const plan = TestBed.runInInjectionContext(() => installmentPlan(signal(30000), signal(true)));
    plan.setCount(count);
    const fixture = TestBed.createComponent(InstallmentCount);
    fixture.componentRef.setInput('plan', plan);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const choosePayment = (value: 'single' | 'installments') => {
      element.querySelector<HTMLInputElement>(`input[value="${value}"]`)!.click();
      fixture.detectChanges();
    };
    const chips = () => [...element.querySelectorAll<HTMLButtonElement>('.chip')];
    const chip = (label: string) => chips().find((item) => item.textContent?.trim() === label)!;
    const click = (button: HTMLButtonElement) => {
      button.click();
      fixture.detectChanges();
    };
    return { plan, element, choosePayment, chips, chip, click };
  }

  it('should start paid at once, with no installment choices', () => {
    const { plan, element, chips } = render();

    expect(element.querySelector<HTMLInputElement>('input[value="single"]')?.checked).toBe(true);
    expect(chips()).toHaveLength(0);
    expect(plan.count()).toBe(1);
  });

  it('should start at two installments and offer the common counts when paid in installments', () => {
    const { plan, choosePayment, chips, chip, click } = render();

    choosePayment('installments');

    expect(plan.count()).toBe(2);
    expect(chips().map((item) => item.textContent?.trim())).toEqual([
      '2x',
      '3x',
      '4x',
      '5x',
      '6x',
      '10x',
      '12x',
      'Outro',
    ]);
    expect(chip('2x').getAttribute('aria-pressed')).toBe('true');

    click(chip('10x'));
    expect(plan.count()).toBe(10);
    expect(chip('10x').getAttribute('aria-pressed')).toBe('true');
  });

  it('should go back to a single payment', () => {
    const { plan, choosePayment, chips } = render(6);

    choosePayment('single');

    expect(plan.count()).toBe(1);
    expect(chips()).toHaveLength(0);
  });

  it('should take any other count with the stepper or by typing', () => {
    const { plan, element, chip, click } = render(3);

    click(chip('Outro'));
    const input = element.querySelector<HTMLInputElement>('.other-input')!;
    expect(input.value).toBe('3');

    click(element.querySelector<HTMLButtonElement>('[aria-label="Uma parcela a mais"]')!);
    expect(plan.count()).toBe(4);

    input.value = '18';
    input.dispatchEvent(new Event('input'));
    expect(plan.count()).toBe(18);

    input.value = '1';
    input.dispatchEvent(new Event('input'));
    expect(plan.count()).toBe(2);
    expect(
      element.querySelector<HTMLButtonElement>('[aria-label="Uma parcela a menos"]')?.disabled,
    ).toBe(false);
  });

  it('should open on the other count when the loaded plan is not a common one', () => {
    const { element, chip } = render(18);

    expect(chip('Outro').getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector<HTMLInputElement>('.other-input')?.value).toBe('18');
  });
});
