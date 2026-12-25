import { LucideIconInput } from '@lucide/angular';

export interface NavigationSubsection {
  id: string;
  label: string;
  path: string;
  count?: number;
  selected?: boolean;
  choose?: () => void;
}

export interface NavigationSection {
  id: string;
  label: string;
  icon: LucideIconInput;
  path?: string;
  exact?: boolean;
  bottom?: boolean;
  count?: number;
  subsections?: readonly NavigationSubsection[];
  choose?: () => void;
}
