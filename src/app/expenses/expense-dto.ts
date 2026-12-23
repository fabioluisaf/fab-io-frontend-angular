import { fromBrazilianDate } from '../core/api';
import { InstitutionDto, toInstitution } from '../payment-methods/institution';
import { byPaymentTypeThenUsage, PaymentType } from '../payment-methods/payment-type';
import { PaymentUsage } from '../payment-methods/payment-usage-api';
import {
  Expense,
  ExpensePeriod,
  InstallmentPart,
  MonthTotals,
  NewExpense,
  TotalLine,
} from './expense';

export interface ExpenseDto {
  id: string;
  data: string | null;
  nome: string;
  valor: number;
  categoria: string;
  descricao: string | null;
  realizado: boolean;
  metodoPagamento: {
    tipo: PaymentType;
    instituicaoFinanceira: InstitutionDto;
  };
  parcela?: {
    numero: number;
    quantidade: number;
    compraParceladaId: string;
    valorTotalCompra: number;
  };
  dataVencimentoFatura?: string;
  mesPlanejado?: string;
  recorrente?: boolean;
}

export interface InstallmentPurchaseDto {
  parcelas: {
    numeroParcela: number;
    valor: number;
    fatura: { dataVencimento: string } | null;
  }[];
}

interface InvoiceDto {
  dataFechamento: string;
}

export interface ExpenseDetailDto {
  data: string | null;
  nome: string;
  valor: number;
  categoria: string;
  metodoPagamento: { id: string };
  fatura: InvoiceDto | null;
  descricao: string | null;
  realizado: boolean;
  grupoPlanejamento?: string | null;
  mesPlanejado?: string | null;
}

export interface PurchaseDetailDto {
  nome: string;
  categoria: string;
  metodoPagamento: { id: string };
  descricao: string | null;
  valorTotal: number;
  quantidadeParcelas: number;
  parcelas: {
    numeroParcela: number;
    valor: number;
    data: string;
    fatura: InvoiceDto | null;
    realizado: boolean;
  }[];
}

export interface CategoryTotalDto {
  categoria: string;
  realizado: number;
  planejado: number;
}

export interface PaymentTotalDto {
  metodoPagamentoId: string;
  nome: string;
  tipo: PaymentType;
  instituicaoFinanceira: InstitutionDto;
  realizado: number;
  planejado: number;
}

export interface PeriodDto {
  ano: number | null;
  mes: number | null;
  quantidade: number;
}

function byLabel(a: TotalLine, b: TotalLine): number {
  return a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base' });
}

export function toMonthTotals(
  categories: CategoryTotalDto[],
  payments: PaymentTotalDto[],
  usage: PaymentUsage,
): MonthTotals {
  const byUsage = byPaymentTypeThenUsage(usage);
  const byCategory = categories
    .map(({ categoria, realizado, planejado }) => ({
      id: categoria,
      label: categoria,
      realized: realizado,
      planned: planejado,
    }))
    .sort(byLabel);
  return {
    realized: byCategory.reduce((sum, line) => sum + line.realized, 0),
    planned: byCategory.reduce((sum, line) => sum + line.planned, 0),
    byCategory,
    byPayment: payments
      .map((dto) => ({
        id: dto.metodoPagamentoId,
        label: dto.nome,
        realized: dto.realizado,
        planned: dto.planejado,
        paymentType: dto.tipo,
        institution: toInstitution(dto.instituicaoFinanceira),
      }))
      .sort((a, b) => byUsage(a, b) || a.label.localeCompare(b.label, 'pt-BR')),
  };
}

export function toExpense(dto: ExpenseDto): Expense {
  return {
    id: dto.id,
    date: fromBrazilianDate(dto.data),
    name: dto.nome,
    amount: dto.valor,
    category: dto.categoria,
    description: dto.descricao || null,
    realized: dto.realizado,
    paymentType: dto.metodoPagamento.tipo,
    institution: toInstitution(dto.metodoPagamento.instituicaoFinanceira),
    installment: dto.parcela
      ? {
          number: dto.parcela.numero,
          count: dto.parcela.quantidade,
          purchaseId: dto.parcela.compraParceladaId,
          purchaseAmount: dto.parcela.valorTotalCompra,
        }
      : null,
    invoiceDueDate: fromBrazilianDate(dto.dataVencimentoFatura ?? null),
    plannedMonth: dto.mesPlanejado ?? null,
    recurring: dto.recorrente ?? false,
  };
}

function toBody(expense: NewExpense) {
  return {
    nome: expense.name,
    categoria: expense.category,
    metodoPagamentoId: expense.paymentMethodId,
    data: expense.date,
    descricao: expense.description,
    faturaPeriodo: expense.invoicePeriod,
    realizado: expense.realized,
  };
}

export function toExpenseBody(expense: NewExpense) {
  return {
    ...toBody(expense),
    valor: expense.amount,
    grupoPlanejamento: expense.group,
    mesPlanejado: expense.plannedMonth ?? null,
  };
}

export function toPurchaseBody(expense: NewExpense) {
  return {
    ...toBody(expense),
    valorTotal: expense.amount,
    quantidadeParcelas: expense.installments,
    ...(expense.installmentAmounts ? { valoresParcelas: expense.installmentAmounts } : {}),
  };
}

export function toPeriod({ ano, mes, quantidade }: PeriodDto): ExpensePeriod {
  return { year: ano, month: mes, count: quantidade };
}

export function expenseChanges(dados: ExpenseDetailDto): NewExpense {
  return {
    name: dados.nome,
    amount: dados.valor,
    category: dados.categoria,
    paymentMethodId: dados.metodoPagamento.id,
    date: fromBrazilianDate(dados.data),
    description: dados.descricao,
    realized: dados.realizado,
    installments: 1,
    invoicePeriod: dados.fatura?.dataFechamento.slice(0, 7) ?? null,
    plannedMonth: dados.mesPlanejado ?? null,
    group: dados.grupoPlanejamento ?? null,
  };
}

export function purchaseChanges(dados: PurchaseDetailDto): NewExpense {
  const parcels = [...dados.parcelas].sort((a, b) => a.numeroParcela - b.numeroParcela);
  const first = parcels[0];
  return {
    name: dados.nome,
    amount: dados.valorTotal,
    category: dados.categoria,
    paymentMethodId: dados.metodoPagamento.id,
    date: fromBrazilianDate(first?.data ?? null),
    description: dados.descricao,
    realized: first?.realizado ?? true,
    installments: dados.quantidadeParcelas,
    installmentAmounts: parcels.map(({ valor }) => valor),
    invoicePeriod: first?.fatura?.dataFechamento.slice(0, 7) ?? null,
    group: null,
  };
}

export function toInstallmentParts(dados: InstallmentPurchaseDto): InstallmentPart[] {
  return dados.parcelas
    .map(({ numeroParcela, valor, fatura }) => ({
      number: numeroParcela,
      amount: valor,
      invoiceDueDate: fatura?.dataVencimento ?? null,
    }))
    .sort((a, b) => a.number - b.number);
}
