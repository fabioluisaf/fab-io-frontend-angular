import {
  afterNextRender,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  Signal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';

export const MAX_TEXT_LENGTH = 255;

export type FormErrors<Field extends string> = Readonly<Record<Field, string | null>>;

export interface FormSubmission {
  readonly submitted: Signal<boolean>;
  readonly saving: Signal<boolean>;
  readonly failed: Signal<boolean>;
  start(event: Event): void;
  fail(): void;
  focusFirstError(): void;
  send<T>(request: Observable<T>, onSuccess: (result: T) => void): void;
}

export function hasErrors(errors: object): boolean {
  return Object.values(errors).some(Boolean);
}

export interface FormSubmissionOptions {
  readonly releaseOnSuccess?: boolean;
}

export function formSubmission({
  releaseOnSuccess = false,
}: FormSubmissionOptions = {}): FormSubmission {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const destroyRef = inject(DestroyRef);
  const injector = inject(Injector);
  const submitted = signal(false);
  const saving = signal(false);
  const failed = signal(false);

  return {
    submitted: submitted.asReadonly(),
    saving: saving.asReadonly(),
    failed: failed.asReadonly(),
    start(event) {
      event.preventDefault();
      submitted.set(true);
    },
    fail() {
      failed.set(true);
    },
    focusFirstError() {
      afterNextRender(() => host.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), {
        injector,
      });
    },
    send(request, onSuccess) {
      saving.set(true);
      failed.set(false);
      request.pipe(takeUntilDestroyed(destroyRef)).subscribe({
        next: (result) => {
          onSuccess(result);
          if (releaseOnSuccess) {
            saving.set(false);
          }
        },
        error: () => {
          saving.set(false);
          failed.set(true);
        },
      });
    },
  };
}
