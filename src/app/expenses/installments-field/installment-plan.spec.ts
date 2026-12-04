import { signal } from '@angular/core';
import { installmentPlan } from './installment-plan';

describe('installmentPlan', () => {
  function setup(total = 10000, available = true) {
    const totalCents = signal(total);
    const canSplit = signal(available);
    return { totalCents, canSplit, plan: installmentPlan(totalCents, canSplit) };
  }

  it('should split the total evenly, leaving the remainder on the first installment', () => {
    const { plan } = setup();

    plan.setCount(3);

    expect(plan.parcelCents()).toEqual([3334, 3333, 3333]);
    expect(plan.adjusted()).toBe(false);
    expect(plan.customAmounts()).toBeNull();
    expect(plan.installmentAmount()).toBeCloseTo(33.333, 3);
  });

  it('should keep the count between 1 and 1000 and in whole numbers', () => {
    const { plan } = setup();

    plan.setCount(0);
    expect(plan.count()).toBe(1);
    plan.setCount(2.7);
    expect(plan.count()).toBe(2);
    plan.setCount(5000);
    expect(plan.count()).toBe(1000);
    plan.setCount(Number.NaN);
    expect(plan.count()).toBe(1);
  });

  it('should be a single installment while splitting is not available', () => {
    const { plan, canSplit } = setup(10000, false);

    plan.setCount(4);
    expect(plan.count()).toBe(1);

    canSplit.set(true);
    expect(plan.count()).toBe(4);
  });

  it('should adjust one installment by hand and update the total', () => {
    const { plan, totalCents } = setup();
    plan.setCount(3);

    plan.changeParcel(1, 5000);

    expect(plan.parcelCents()).toEqual([3334, 5000, 3333]);
    expect(totalCents()).toBe(11667);
    expect(plan.adjusted()).toBe(true);
    expect(plan.customAmounts()).toEqual([33.34, 50, 33.33]);
  });

  it('should drop the adjusted installments when the total, the count or the split changes', () => {
    const { plan, totalCents } = setup();
    plan.setCount(2);

    plan.changeParcel(0, 7000);
    plan.splitEvenly();
    expect(plan.parcelCents()).toEqual([6000, 6000]);

    plan.changeParcel(0, 7000);
    plan.changeTotal(3000);
    expect(totalCents()).toBe(3000);
    expect(plan.parcelCents()).toEqual([1500, 1500]);

    plan.changeParcel(0, 1000);
    plan.setCount(3);
    expect(plan.adjusted()).toBe(false);
  });

  it('should load saved installments, keeping them only when they were adjusted', () => {
    const { plan } = setup(10000);

    plan.load(3, [3334, 3333, 3333]);
    expect(plan.adjusted()).toBe(false);

    plan.load(3, [5000, 2500, 2500]);
    expect(plan.adjusted()).toBe(true);
    expect(plan.parcelCents()).toEqual([5000, 2500, 2500]);

    plan.load(1, null);
    expect(plan.count()).toBe(1);
    expect(plan.adjusted()).toBe(false);
  });
});
