import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AppUpdates {
  private readonly document = inject(DOCUMENT);
  private updateReady = false;

  constructor() {
    const updates = inject(SwUpdate);
    if (!updates.isEnabled) {
      return;
    }
    const reloadWhenHidden = () => {
      if (this.updateReady && this.document.visibilityState === 'hidden') {
        this.document.location.reload();
      }
    };
    this.document.addEventListener('visibilitychange', reloadWhenHidden);
    inject(DestroyRef).onDestroy(() =>
      this.document.removeEventListener('visibilitychange', reloadWhenHidden),
    );
    updates.versionUpdates
      .pipe(
        filter((event) => event.type === 'VERSION_READY'),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.updateReady = true;
        reloadWhenHidden();
      });
  }
}
