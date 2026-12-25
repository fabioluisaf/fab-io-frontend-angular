import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { LucideDynamicIcon, LucideMenu } from '@lucide/angular';
import { filter, map } from 'rxjs';
import { NavigationSection, NavigationSubsection } from './navigation-section';

interface SectionView extends NavigationSection {
  active: boolean;
  footer: boolean;
  count: number;
  subsections: readonly (NavigationSubsection & { active: boolean })[];
}

@Component({
  selector: 'app-side-navigation',
  imports: [LucideDynamicIcon, LucideMenu, NgTemplateOutlet, RouterLink],
  templateUrl: './side-navigation.html',
  styleUrl: './side-navigation.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.expanded]': 'expanded()',
    '(keydown.escape)': 'openSection.set(null)',
  },
})
export class SideNavigation {
  private readonly router = inject(Router);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(({ urlAfterRedirects }) => pathOf(urlAfterRedirects)),
    ),
    { initialValue: pathOf(this.router.url) },
  );

  readonly sections = input.required<readonly NavigationSection[]>();
  readonly expanded = model(false);

  protected readonly openSection = signal<string | null>(null);

  protected readonly views = computed<SectionView[]>(() => {
    const path = this.path();
    const sections = this.sections();
    const footer = sections.find(({ bottom }) => bottom);

    return sections.map((section) => {
      const active = section.path !== undefined && isAt(path, section.path, section.exact);

      return {
        ...section,
        active,
        footer: section === footer,
        count: section.count ?? 0,
        subsections: (section.subsections ?? []).map((subsection) => ({
          ...subsection,
          active: active && (subsection.selected ?? path === subsection.path),
        })),
      };
    });
  });

  protected toggle(): void {
    this.openSection.set(null);
    this.expanded.update((expanded) => !expanded);
  }

  protected choose(item: { choose?: () => void }): void {
    this.openSection.set(null);
    item.choose?.();
  }

  protected onFocusOut(event: FocusEvent): void {
    const item = event.currentTarget as HTMLElement;
    if (!item.contains(event.relatedTarget as Node | null)) {
      this.openSection.set(null);
    }
  }
}

function pathOf(url: string): string {
  return url.split(/[?#]/)[0];
}

function isAt(path: string, target: string, exact = false): boolean {
  return path === target || (!exact && path.startsWith(`${target}/`));
}
