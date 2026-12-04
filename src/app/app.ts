import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OverlayScrollbar } from './shared/overlay-scrollbar/overlay-scrollbar';
import { StatusBanner } from './shared/status-banner/status-banner';

@Component({
  selector: 'app-root',
  imports: [OverlayScrollbar, RouterOutlet, StatusBanner],
  template: `
    <app-status-banner />
    <main>
      <router-outlet />
    </main>
    <app-overlay-scrollbar />
  `,
  styles: `
    :host {
      display: block;
      padding-block-start: var(--safe-area-top);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
