import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

export const SECTION_FORWARD = 'section-forward';
export const SECTION_BACK = 'section-back';

const SECTION_ORDER = [
  'gastos/calendario',
  'gastos',
  'gastos/totais',
  'gastos/planejamento',
  'gastos/faturas',
  'gastos/configuracoes',
];

export function isWebKitEngine(userAgent: string): boolean {
  return /AppleWebKit/.test(userAgent) && !/Chrome\/|Chromium\//.test(userAgent);
}

function leafPath(root: ActivatedRouteSnapshot): string {
  let route = root;
  while (route.firstChild) {
    route = route.firstChild;
  }
  return route.pathFromRoot
    .map((snapshot) => snapshot.routeConfig?.path ?? '')
    .filter((path) => path !== '')
    .join('/');
}

function sectionIndex(path: string): number {
  const matches = SECTION_ORDER.map((section, index) => ({ section, index })).filter(
    ({ section }) => path === section || path.startsWith(`${section}/`),
  );

  matches.sort((a, b) => a.section.length - b.section.length);

  return matches.at(-1)?.index ?? -1;
}

export function sectionSlide(from: string, to: string): string[] {
  const fromIndex = sectionIndex(from);
  const toIndex = sectionIndex(to);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return [];
  }
  return [toIndex > fromIndex ? SECTION_FORWARD : SECTION_BACK];
}

export function tagViewTransitionTypes({ transition, from, to }: ViewTransitionInfo): void {
  if (isWebKitEngine(navigator.userAgent)) {
    transition.skipTransition();
    return;
  }
  for (const type of sectionSlide(leafPath(from), leafPath(to))) {
    transition.types?.add(type);
  }
}
