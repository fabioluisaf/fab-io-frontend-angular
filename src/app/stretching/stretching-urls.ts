import { API_URL } from '../core/api';

export const STRETCHING_URL = `${API_URL}/alongamentos`;

export function stretchUrl(code: string): string {
  return `${STRETCHING_URL}/catalogo/${encodeURIComponent(code)}`;
}

export function stretchImageUrl(code: string, photoVersion: number | null = null): string {
  const url = `${stretchUrl(code)}/imagem`;
  return photoVersion === null ? url : `${url}?v=${photoVersion}`;
}

export function routineUrl(id: string): string {
  return `${STRETCHING_URL}/rotinas/${encodeURIComponent(id)}`;
}
