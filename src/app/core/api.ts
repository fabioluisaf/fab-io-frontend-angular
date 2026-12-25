export const API_URL = '/api';
export const STRETCHING_API_URL = `${API_URL}/alongamentos`;
export const FUELING_API_URL = `${API_URL}/abastecimentos`;
export const MAX_PAGE_SIZE = 200;

export interface ApiResponse<T> {
  dados: T;
  versao?: string;
}

export interface ApiPage<T> extends ApiResponse<T[]> {
  paginacao: {
    pagina: number;
    tamanho: number;
    totalElementos: number;
    totalPaginas: number;
  };
}

export interface Page<T> {
  items: T[];
  hasNext: boolean;
}

export function fromBrazilianDate(date: string | null): string | null {
  if (!date) {
    return null;
  }
  const [day, month, year] = date.split('/');
  return `${year}-${month}-${day}`;
}

export function toPage<T, R>(response: ApiPage<T>, mapItem: (item: T) => R): Page<R> {
  const { pagina, totalPaginas } = response.paginacao;
  return { items: response.dados.map(mapItem), hasNext: pagina + 1 < totalPaginas };
}
