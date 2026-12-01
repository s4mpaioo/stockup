/**
 * Tipos dos DTOs de domínio do backend (vendas, estoque, clientes, crediário).
 * BigDecimal chega como number no JSON; LocalDate/LocalDateTime como string ISO.
 */

export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'CREDITO_A_VISTA' | 'CREDITO_PARCELADO' | 'DEBITO' | 'BOLETO';
export type Periodicidade = 'SEMANAL' | 'QUINZENAL' | 'MENSAL';
export type StatusVenda = 'CONCLUIDA' | 'PENDENTE' | 'CANCELADA' | 'ESTORNADA';
export type StatusParcela = 'PENDENTE' | 'PAGA' | 'ATRASADA';
export type StatusProduto = 'EM_ESTOQUE' | 'ESGOTADO';
export type TipoEstoque = 'PAR' | 'FICHA';

/** VendaResponseDTO */
export interface Venda {
  id: number;
  dataVenda: string;
  valorTotal: number;
  desconto: number | null;
  lucro: number | null;
  formaPagamento: FormaPagamento;
  quantidadeParcelas: number | null;
  status: StatusVenda;
  clienteId: number | null;
  clienteNome: string | null;
  lojaId: number;
}

/** ClienteResponseDTO */
export interface Cliente {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  lojaId: number;
}

/** ParcelaResponseDTO */
export interface Parcela {
  id: number;
  numero: number;
  valor: number;
  dataVencimento: string;
  statusParcela: StatusParcela;
  dividaId: number;
  dataPagamento: string | null;
}

/** DividaResponseDTO */
export interface Divida {
  dividaId: number;
  valorTotal: number;
  quantidadeParcelas: number;
  periodicidade: Periodicidade;
  quitada: boolean;
  vendaId: number;
  clienteId: number;
  clienteNome: string;
  lojaId: number;
  parcelas: Parcela[];
}

/** ProdutoResponseDTO */
export interface Produto {
  id: number;
  nome: string;
  marca: string;
  referencia: string;
  cor: string;
  modelo: string;
  status: StatusProduto;
  estoqueMinimo: number;
  descricao: string | null;
}

/**
 * EstoqueTamanhoResponseDTO.
 * `id` AINDA NÃO é enviado pelo backend; sem ele não é possível montar
 * CadastroItemVendaVarejoDTO.estoqueTamanhoId. Por isso é opcional aqui.
 */
export interface EstoqueTamanho {
  id?: number;
  tamanho: string;
  quantidade: number;
}

/** EstoqueProdutoResponseDTO */
export interface EstoqueProduto {
  estoqueProdutoId: number;
  produtoId: number;
  nomeProduto: string;
  referencia: string;
  cor: string;
  statusProduto: StatusProduto;
  tipoEstoque: TipoEstoque;
  precoCusto: number;
  precoVenda: number;
  ficha: string | null;
  quantidadeFichas: number | null;
  tamanhos: EstoqueTamanho[] | null;
}

/** CadastroVendaDTO */
export interface NovaVenda {
  clienteId: number | null;
  lojaId: number;
  formaPagamento: FormaPagamento;
  quantidadeParcelas: number | null;
  periodicidade: Periodicidade | null;
  desconto: number;
  itensVarejo: { estoqueTamanhoId: number; quantidadePares: number }[] | null;
  itensAtacado: { estoqueProdutoId: number; quantidadeFichas: number }[] | null;
}
