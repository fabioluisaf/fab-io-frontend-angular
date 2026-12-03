import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideLibraryBig, LucideListChecks, LucidePlus } from '@lucide/angular';
import { SlidingIndicator } from '../../shared/sliding-indicator';

@Component({
  selector: 'app-stretching-control-bar',
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideLibraryBig,
    LucideListChecks,
    LucidePlus,
    SlidingIndicator,
  ],
  templateUrl: './stretching-control-bar.html',
  styleUrl: '../../control-bar/control-bar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchingControlBar {}
