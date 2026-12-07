export type ActionId =
  | 'edit'
  | 'copy'
  | 'realize'
  | 'link'
  | 'apply'
  | 'repeat'
  | 'skip'
  | 'delete'
  | 'done'
  | 'undo'
  | 'add'
  | 'select';

export interface ItemAction {
  id: ActionId;
  label: string;
  shortLabel?: string;
}

export type StartActions = readonly [ItemAction, ...ItemAction[]];

export const EDIT_ACTION: ItemAction = { id: 'edit', label: 'Editar' };
export const COPY_ACTION: ItemAction = { id: 'copy', label: 'Copiar' };
export const REALIZE_ACTION: ItemAction = { id: 'realize', label: 'Realizar' };
export const LINK_ACTION: ItemAction = { id: 'link', label: 'Já lancei' };
export const APPLY_ACTION: ItemAction = { id: 'apply', label: 'Aplicar' };
export const REPEAT_ACTION: ItemAction = {
  id: 'repeat',
  label: 'Tornar recorrente',
  shortLabel: 'Repetir',
};
export const SKIP_ACTION: ItemAction = { id: 'skip', label: 'Pular' };
export const SELECT_ACTION: ItemAction = { id: 'select', label: 'Selecionar' };
export const DELETE_ACTION: ItemAction = { id: 'delete', label: 'Excluir' };
export const DONE_ACTION: ItemAction = { id: 'done', label: 'Feito' };
export const UNDO_ACTION: ItemAction = { id: 'undo', label: 'Desfazer' };
export const ADD_ACTION: ItemAction = {
  id: 'add',
  label: 'Adicionar a uma rotina',
  shortLabel: 'Adicionar',
};

export const ACTION_COLORS: Readonly<Record<ActionId, string>> = {
  edit: 'var(--color-primary)',
  copy: 'var(--color-info)',
  realize: 'var(--color-success)',
  link: 'var(--color-info)',
  apply: 'var(--color-success)',
  repeat: 'var(--color-info)',
  skip: 'var(--color-warning)',
  delete: 'var(--color-danger)',
  done: 'var(--color-success)',
  undo: 'var(--color-warning)',
  add: 'var(--color-info)',
  select: 'var(--color-primary)',
};
