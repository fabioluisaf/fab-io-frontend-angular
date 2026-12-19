export type SettingsScreen =
  'account' | 'sharing' | 'methods' | 'institutions' | 'appearance' | 'data' | 'about';

export type SettingsApp = 'expenses' | 'stretching';

export const SETTINGS_MENUS: Readonly<Record<SettingsApp, readonly (readonly SettingsScreen[])[]>> =
  {
    expenses: [
      ['account', 'sharing'],
      ['methods', 'institutions'],
      ['appearance', 'data', 'about'],
    ],
    stretching: [['appearance', 'about']],
  };

export const SETTINGS_TITLES: Readonly<Record<SettingsScreen, string>> = {
  account: 'Conta',
  sharing: 'Compartilhamento',
  methods: 'Métodos de pagamento',
  institutions: 'Instituições',
  appearance: 'Aparência',
  data: 'Dados e backup',
  about: 'Sobre',
};

export const SETTINGS_PATHS: Readonly<Record<SettingsScreen, string>> = {
  account: 'conta',
  sharing: 'compartilhamento',
  methods: 'metodos-pagamento',
  institutions: 'instituicoes',
  appearance: 'aparencia',
  data: 'dados',
  about: 'sobre',
};

export function settingsUrl(screen: SettingsScreen): string {
  return `/gastos/configuracoes/${SETTINGS_PATHS[screen]}`;
}

export function settingsScreenOf(path: string): SettingsScreen {
  const screens = Object.keys(SETTINGS_PATHS) as SettingsScreen[];
  return screens.find((screen) => SETTINGS_PATHS[screen] === path) ?? 'account';
}
