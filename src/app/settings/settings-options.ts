export type SettingsScreen =
  'account' | 'sharing' | 'methods' | 'institutions' | 'cars' | 'appearance' | 'data' | 'about';

export type SettingsApp = 'expenses' | 'stretching' | 'fueling';

export const SETTINGS_MENUS: Readonly<Record<SettingsApp, readonly (readonly SettingsScreen[])[]>> =
  {
    expenses: [
      ['account', 'sharing'],
      ['methods', 'institutions'],
      ['appearance', 'data', 'about'],
    ],
    stretching: [['appearance', 'about']],
    fueling: [['cars'], ['appearance', 'data', 'about']],
  };

export const SETTINGS_TITLES: Readonly<Record<SettingsScreen, string>> = {
  account: 'Conta',
  sharing: 'Compartilhamento',
  methods: 'Métodos de pagamento',
  institutions: 'Instituições',
  cars: 'Carros',
  appearance: 'Aparência',
  data: 'Dados e backup',
  about: 'Sobre',
};

export const SETTINGS_PATHS: Readonly<Record<SettingsScreen, string>> = {
  account: 'conta',
  sharing: 'compartilhamento',
  methods: 'metodos-pagamento',
  institutions: 'instituicoes',
  cars: 'carros',
  appearance: 'aparencia',
  data: 'dados',
  about: 'sobre',
};

export const SETTINGS_ROOTS: Readonly<Record<SettingsApp, string>> = {
  expenses: '/gastos/configuracoes',
  stretching: '/alongamentos/configuracoes',
  fueling: '/abastecimentos/configuracoes',
};

export function settingsUrl(screen: SettingsScreen, app: SettingsApp = 'expenses'): string {
  return `${SETTINGS_ROOTS[app]}/${SETTINGS_PATHS[screen]}`;
}

export function settingsScreenOf(path: string, app: SettingsApp = 'expenses'): SettingsScreen {
  const screens = SETTINGS_MENUS[app].flat();

  return screens.find((screen) => SETTINGS_PATHS[screen] === path) ?? screens[0];
}

export function settingsSubsections(
  app: SettingsApp,
): { id: SettingsScreen; label: string; path: string }[] {
  return SETTINGS_MENUS[app].flat().map((screen) => ({
    id: screen,
    label: SETTINGS_TITLES[screen],
    path: settingsUrl(screen, app),
  }));
}
