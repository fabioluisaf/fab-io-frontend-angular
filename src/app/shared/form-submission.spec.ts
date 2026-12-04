import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { formSubmission, hasErrors } from './form-submission';

@Component({
  template: `
    <input class="ok" />
    <input class="invalid" [attr.aria-invalid]="submission.submitted() ? true : null" />
  `,
})
class Host {
  readonly submission = formSubmission();
}

@Component({ template: '' })
class ReleasingHost {
  readonly submission = formSubmission({ releaseOnSuccess: true });
}

describe('formSubmission', () => {
  let fixture: ComponentFixture<Host>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('should stop the page from submitting and focus the first field with an error', async () => {
    const { submission } = fixture.componentInstance;
    const event = new Event('submit', { cancelable: true });

    submission.start(event);
    submission.focusFirstError();
    await fixture.whenStable();

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.className).toBe('invalid');
  });

  it('should report progress and failure, and allow trying again', () => {
    const { submission } = fixture.componentInstance;
    const first = new Subject<string>();
    const saved = vi.fn();

    submission.send(first, saved);
    expect(submission.saving()).toBe(true);

    first.error(new Error());
    expect(submission.saving()).toBe(false);
    expect(submission.failed()).toBe(true);

    const second = new Subject<string>();
    submission.send(second, saved);
    expect(submission.failed()).toBe(false);

    second.next('ok');
    expect(saved).toHaveBeenCalledExactlyOnceWith('ok');
  });

  it('should keep saving after success, while the form closes', () => {
    const { submission } = fixture.componentInstance;
    const request = new Subject<void>();

    submission.send(request, () => undefined);
    request.next();

    expect(submission.saving()).toBe(true);
  });

  it('should release saving after success when the form stays open', () => {
    const { submission } = TestBed.createComponent(ReleasingHost).componentInstance;
    const request = new Subject<void>();
    let savingWhenDone: boolean | null = null;

    submission.send(request, () => (savingWhenDone = submission.saving()));
    request.next();

    expect(savingWhenDone).toBe(true);
    expect(submission.saving()).toBe(false);
  });

  it('should report a failure found before sending', () => {
    const { submission } = fixture.componentInstance;

    submission.fail();

    expect(submission.failed()).toBe(true);
  });

  it('should ignore the answer after the form is gone', () => {
    const request = new Subject<void>();
    const saved = vi.fn();
    fixture.componentInstance.submission.send(request, saved);

    fixture.destroy();
    request.next();

    expect(saved).not.toHaveBeenCalled();
  });

  it('should tell whether any field has an error', () => {
    expect(hasErrors({ name: null, amount: null })).toBe(false);
    expect(hasErrors({ name: null, amount: 'Informe o valor.' })).toBe(true);
  });
});
