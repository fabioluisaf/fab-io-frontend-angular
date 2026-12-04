import {
  LucideBed,
  LucideBike,
  LucideCoffee,
  LucideDumbbell,
  LucideFootprints,
  LucideIconData,
  LucideIconInput,
  LucideLaptop,
  LucideLeaf,
  LucideMoon,
  LucideMountain,
  LucidePersonStanding,
  LucidePlane,
  LucideSun,
  LucideSunrise,
  LucideSunset,
  LucideVolleyball,
  LucideWaves,
} from '@lucide/angular';

export const ROLLER_SKATE: LucideIconData = {
  name: 'roller-skate',
  node: [
    ['path', { d: 'M5 3h5v6l6 2a3 3 0 0 1 3 3v2H5Z' }],
    ['path', { d: 'M7 6h3' }],
    ['circle', { cx: '8', cy: '19.5', r: '1.5' }],
    ['circle', { cx: '16', cy: '19.5', r: '1.5' }],
  ],
};

export interface CoverIcon {
  code: string;
  label: string;
  icon: LucideIconInput;
}

export interface CoverIconGroup {
  title: string;
  icons: readonly CoverIcon[];
}

export const COVER_ICON_GROUPS: readonly CoverIconGroup[] = [
  {
    title: 'Horário',
    icons: [
      { code: 'manha', label: 'Manhã', icon: LucideSunrise },
      { code: 'ao-acordar', label: 'Ao acordar', icon: LucideCoffee },
      { code: 'tarde', label: 'Tarde', icon: LucideSun },
      { code: 'fim-de-tarde', label: 'Fim de tarde', icon: LucideSunset },
      { code: 'noite', label: 'Noite', icon: LucideMoon },
      { code: 'antes-de-dormir', label: 'Antes de dormir', icon: LucideBed },
    ],
  },
  {
    title: 'Atividade',
    icons: [
      { code: 'alongamento', label: 'Alongamento', icon: LucidePersonStanding },
      { code: 'natacao', label: 'Natação', icon: LucideWaves },
      { code: 'patins', label: 'Patins', icon: ROLLER_SKATE },
      { code: 'corrida', label: 'Corrida', icon: LucideFootprints },
      { code: 'bike', label: 'Bike', icon: LucideBike },
      { code: 'academia', label: 'Academia', icon: LucideDumbbell },
      { code: 'trilha', label: 'Trilha', icon: LucideMountain },
      { code: 'esportes', label: 'Esportes', icon: LucideVolleyball },
      { code: 'trabalho', label: 'Trabalho', icon: LucideLaptop },
      { code: 'viagem', label: 'Viagem', icon: LucidePlane },
      { code: 'relaxar', label: 'Relaxar', icon: LucideLeaf },
    ],
  },
];

const ICONS_BY_CODE = new Map(
  COVER_ICON_GROUPS.flatMap(({ icons }) => icons).map((icon) => [icon.code, icon]),
);

export function coverIcon(code: string | null): CoverIcon | null {
  return code ? (ICONS_BY_CODE.get(code) ?? null) : null;
}
