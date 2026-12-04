import { TestBed } from '@angular/core/testing';
import { Goal, RoutineStep, Stretch } from '../stretch';
import { TargetForm } from './target-form';

const POMBO: Stretch = {
  code: 'pombo',
  area: 'GLUTEOS',
  name: 'Pombo',
  description: 'x',
  measure: 'time',
  sides: 'each',
  target: 30,
  customized: false,
  customPhoto: false,
  imageUrl: null,
};

describe('TargetForm', () => {
  async function render(step: RoutineStep) {
    const fixture = TestBed.createComponent(TargetForm);
    fixture.componentRef.setInput('step', step);
    const saved: (Goal | null)[] = [];
    fixture.componentInstance.saved.subscribe((goal) => saved.push(goal));
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const choose = async (label: string) => {
      [...element.querySelectorAll<HTMLLabelElement>('label.option')]
        .find((option) => option.textContent?.trim() === label)
        ?.querySelector('input')
        ?.click();
      await fixture.whenStable();
    };
    const value = () => element.querySelector('.stepper-value')?.textContent?.trim();
    const submit = () => element.querySelector('form')?.dispatchEvent(new Event('submit'));
    return { choose, value, submit, saved };
  }

  it('should switch to repetitions and send the measure with the target', async () => {
    const form = await render({
      stretch: POMBO,
      measure: 'time',
      sides: 'each',
      target: 30,
      customTarget: false,
    });

    await form.choose('Repetições');
    expect(form.value()).toBe('10 repetições cada lado');

    form.submit();
    expect(form.saved).toEqual([{ measure: 'reps', sides: 'each', target: 10 }]);
  });

  it('should go back to the catalog target when its measure is chosen again', async () => {
    const form = await render({
      stretch: POMBO,
      measure: 'reps',
      sides: 'each',
      target: 8,
      customTarget: true,
    });

    expect(form.value()).toBe('8 repetições cada lado');
    await form.choose('Tempo');
    expect(form.value()).toBe('30 s cada lado');

    form.submit();
    expect(form.saved).toEqual([null]);
  });

  it('should make the stretch two-sided only in this routine', async () => {
    const form = await render({
      stretch: POMBO,
      measure: 'time',
      sides: 'each',
      target: 30,
      customTarget: false,
    });

    await form.choose('Completo');
    expect(form.value()).toBe('30 s');

    form.submit();
    expect(form.saved).toEqual([{ measure: 'time', sides: 'both', target: 30 }]);
  });
});
