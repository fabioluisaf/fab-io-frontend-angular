import {
  BodyArea,
  Measure,
  Routine,
  RoutineChanges,
  Sides,
  Stretch,
  StretchDetails,
} from './stretch';
import { routineUrl, stretchImageUrl } from './stretching-urls';

export type MeasureDto = 'TEMPO' | 'REPETICOES';
export type SidesDto = 'COMPLETO' | 'UNILATERAL';

export interface StretchDto {
  codigo: string;
  area: string;
  nome: string;
  descricao: string;
  medida: MeasureDto;
  lados: SidesDto;
  meta: number;
  personalizado: boolean;
  imagem: boolean;
  fotoVersao: number | null;
}

export interface RoutineDto {
  id: string;
  nome: string;
  icone: string | null;
  capaVersao: number | null;
  segundos: number;
  etapas: {
    alongamento: StretchDto;
    medida: MeasureDto;
    lados: SidesDto;
    meta: number;
    metaPersonalizada: boolean;
  }[];
}

export interface BodyAreaDto {
  codigo: string;
  nome: string;
}

const MEASURES: Readonly<Record<MeasureDto, Measure>> = { TEMPO: 'time', REPETICOES: 'reps' };
const MEASURE_DTOS: Readonly<Record<Measure, MeasureDto>> = { time: 'TEMPO', reps: 'REPETICOES' };
const SIDES: Readonly<Record<SidesDto, Sides>> = { COMPLETO: 'both', UNILATERAL: 'each' };
const SIDES_DTOS: Readonly<Record<Sides, SidesDto>> = { both: 'COMPLETO', each: 'UNILATERAL' };

export function toStretch(dto: StretchDto): Stretch {
  return {
    code: dto.codigo,
    area: dto.area,
    name: dto.nome,
    description: dto.descricao,
    measure: MEASURES[dto.medida],
    sides: SIDES[dto.lados],
    target: dto.meta,
    customized: dto.personalizado,
    customPhoto: dto.fotoVersao !== null,
    imageUrl: dto.imagem ? stretchImageUrl(dto.codigo, dto.fotoVersao) : null,
  };
}

export function toRoutine(dto: RoutineDto): Routine {
  return {
    id: dto.id,
    name: dto.nome,
    icon: dto.icone,
    coverUrl: dto.capaVersao === null ? null : `${routineUrl(dto.id)}/capa?v=${dto.capaVersao}`,
    seconds: dto.segundos,
    steps: dto.etapas.map((etapa) => ({
      stretch: toStretch(etapa.alongamento),
      measure: MEASURES[etapa.medida],
      sides: SIDES[etapa.lados],
      target: etapa.meta,
      customTarget: etapa.metaPersonalizada,
    })),
  };
}

export function toStretchBody(details: StretchDetails) {
  return {
    nome: details.name,
    descricao: details.description,
    medida: MEASURE_DTOS[details.measure],
    lados: SIDES_DTOS[details.sides],
    meta: details.target,
  };
}

export function toRoutineBody({ name, items }: RoutineChanges) {
  return {
    nome: name,
    itens: items.map(({ code, goal }) => ({
      alongamento: code,
      meta: goal?.target ?? null,
      medida: goal ? MEASURE_DTOS[goal.measure] : null,
      lados: goal ? SIDES_DTOS[goal.sides] : null,
    })),
  };
}

export function toBodyArea({ codigo, nome }: BodyAreaDto): BodyArea {
  return { code: codigo, name: nome };
}
