import { fromBrazilianDate } from '../core/api';
import { InstitutionDto, toInstitution } from '../payment-methods/institution';
import { PaymentType } from '../payment-methods/payment-type';
import {
  Frequency,
  NewRecurring,
  PendingDate,
  Recurring,
  RecurringSuggestion,
  ResolvedOccurrence,
  Weekday,
} from './recurring';

export interface RecurringDto {
  id: string;
  nome: string;
  valor: number;
  valorEstimado: boolean;
  categoria: string;
  metodoPagamentoId: string;
  metodoPagamento: { tipo: PaymentType; instituicaoFinanceira: InstitutionDto };
  descricao: string | null;
  frequencia: Frequency;
  intervalo: number;
  diasSemana: Weekday[];
  inicio: string;
  fim: string | null;
  lancamentoAutomatico: boolean;
  proximaData: string | null;
  pendentes: number;
  aumento: { valorAnterior: number; valorAtual: number; data: string } | null;
  grupoPlanejamento: string | null;
}

export interface SuggestionDto {
  nome: string;
  valor: number;
  valorEstimado: boolean;
  categoria: string;
  metodoPagamentoId: string;
  frequencia: Frequency;
  proximaData: string;
  vezes: number;
}

export interface PendingDto {
  recorrenteId: string;
  data: string;
  lancamentoAutomatico: boolean;
}

export interface ResolvedDto {
  data: string;
  gastoId: string | null;
  valor: number | null;
  automatica: boolean;
}

function requiredDate(date: string): string {
  return fromBrazilianDate(date) ?? '';
}

export function toPendingDate(dto: PendingDto): PendingDate {
  return {
    recurringId: dto.recorrenteId,
    date: requiredDate(dto.data),
    automatic: dto.lancamentoAutomatico,
  };
}

export function toRecurring(dto: RecurringDto): Recurring {
  return {
    id: dto.id,
    name: dto.nome,
    amount: dto.valor,
    estimated: dto.valorEstimado,
    category: dto.categoria,
    paymentMethodId: dto.metodoPagamentoId,
    paymentType: dto.metodoPagamento.tipo,
    institution: toInstitution(dto.metodoPagamento.instituicaoFinanceira),
    description: dto.descricao,
    frequency: dto.frequencia,
    interval: dto.intervalo,
    weekdays: dto.diasSemana,
    start: requiredDate(dto.inicio),
    end: fromBrazilianDate(dto.fim),
    automatic: dto.lancamentoAutomatico,
    nextDate: fromBrazilianDate(dto.proximaData),
    pending: dto.pendentes,
    increase: dto.aumento && {
      previous: dto.aumento.valorAnterior,
      current: dto.aumento.valorAtual,
      date: requiredDate(dto.aumento.data),
    },
    group: dto.grupoPlanejamento,
  };
}

export function toRecurringBody(recurring: NewRecurring) {
  return {
    nome: recurring.name,
    valor: recurring.amount,
    valorEstimado: recurring.estimated,
    categoria: recurring.category,
    metodoPagamentoId: recurring.paymentMethodId,
    descricao: recurring.description,
    frequencia: recurring.frequency,
    intervalo: recurring.interval,
    diasSemana: recurring.weekdays,
    inicio: recurring.start,
    fim: recurring.end,
    lancamentoAutomatico: recurring.automatic,
    grupoPlanejamento: recurring.group,
  };
}

export function toSuggestion(dto: SuggestionDto): RecurringSuggestion {
  return {
    name: dto.nome,
    amount: dto.valor,
    estimated: dto.valorEstimado,
    category: dto.categoria,
    paymentMethodId: dto.metodoPagamentoId,
    frequency: dto.frequencia,
    nextDate: requiredDate(dto.proximaData),
    times: dto.vezes,
  };
}

export function toResolvedOccurrence(dto: ResolvedDto): ResolvedOccurrence {
  return {
    date: requiredDate(dto.data),
    expenseId: dto.gastoId,
    amount: dto.valor,
    automatic: dto.automatica,
  };
}
