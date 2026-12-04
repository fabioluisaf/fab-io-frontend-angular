import { matchesText } from '../../shared/text-search';
import { BodyArea, Stretch } from '../stretch';

export interface CatalogSection {
  area: BodyArea;
  stretches: Stretch[];
}

export function catalogSections(
  catalog: readonly Stretch[],
  areas: readonly BodyArea[],
  search: string,
  area: string | null,
): CatalogSection[] {
  const stretches = catalog.filter(
    (stretch) =>
      (area === null || stretch.area === area) &&
      matchesText(`${stretch.name} ${stretch.description}`, search),
  );
  return areas
    .map((item) => ({ area: item, stretches: stretches.filter(({ area }) => area === item.code) }))
    .filter((section) => section.stretches.length > 0);
}
