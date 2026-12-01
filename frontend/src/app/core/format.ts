import { FormaPagamento, Periodicidade, StatusParcela, StatusVenda } from './api/dominio.models';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moedaCurta = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 });
const inteiro = new Intl.NumberFormat('pt-BR');
const pct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

export const brl = (v: number | null | undefined) => moeda.format(v ?? 0);
export const brlCurto = (v: number) => (Math.abs(v) >= 10000 ? moedaCurta.format(v) : moeda.format(v));
export const num = (v: number) => inteiro.format(v);
export const porcento = (v: number) => pct.format(v);

/** "2026-11-30T14:05:00" → Date local (sem deslocar fuso). */
export function data(iso: string): Date {
  const [d, t = '00:00:00'] = iso.split('T');
  const [a, m, dia] = d.split('-').map(Number);
  const [h, min, s] = t.split(':').map((x) => parseInt(x, 10) || 0);
  return new Date(a, m - 1, dia, h, min, s);
}

export const dataCurta = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const dataLonga = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
export const dataHora = (d: Date) =>
  `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;

export const FORMAS: Record<FormaPagamento, string> = {
  PIX: 'Pix',
  DINHEIRO: 'Dinheiro',
  DEBITO: 'Débito',
  CREDITO_A_VISTA: 'Crédito à vista',
  CREDITO_PARCELADO: 'Crédito parcelado',
  BOLETO: 'Boleto / crediário',
};

export const PERIODICIDADES: Record<Periodicidade, string> = {
  SEMANAL: 'Semanal',
  QUINZENAL: 'Quinzenal',
  MENSAL: 'Mensal',
};

/** Status sempre com texto (e ícone na tela), nunca só cor. */
export const STATUS_VENDA: Record<StatusVenda, { rotulo: string; tom: 'ok' | 'aviso' | 'erro' | 'neutro' }> = {
  CONCLUIDA: { rotulo: 'Concluída', tom: 'ok' },
  PENDENTE: { rotulo: 'Pendente', tom: 'aviso' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'erro' },
  ESTORNADA: { rotulo: 'Estornada', tom: 'neutro' },
};

export const STATUS_PARCELA: Record<StatusParcela, string> = {
  PENDENTE: 'Pendente',
  PAGA: 'Paga',
  ATRASADA: 'Atrasada',
};

/** "N36" → "36"; "T" → "Único". */
export const rotuloTamanho = (t: string) => (t.startsWith('N') ? t.slice(1) : t === 'T' ? 'Único' : t);
/** "F12" → "Ficha 12 pares". */
export const rotuloFicha = (f: string | null) => (f && f.startsWith('F') ? `Ficha ${f.slice(1)} pares` : 'Ficha');
