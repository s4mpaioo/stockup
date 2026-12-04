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
  email: string | null;
  telefone: string | null;
  lojaId: number;
}

/** CadastroClienteDTO */
export interface NovoCliente {
  nome: string;
  email: string | null;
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
  cancelada?: boolean;
  vendaId: number;
  clienteId: number;
  clienteNome: string;
  lojaId: number;
  parcelas: Parcela[];
}

/** CadastroDividaDTO (backend ainda vai ser feito) */
export interface NovaDivida {
  clienteId: number;
  lojaId: number;
  valorTotal: number;
  quantidadeParcelas: number;
  primeiroVencimento: string;
  periodicidade: Periodicidade;
  formaPagamento: FormaPagamento;
}

/** RenegociarDividaDTO (backend ainda vai ser feito): vale só para o que falta pagar. */
export interface RenegociacaoDivida {
  valorRestante: number;
  quantidadeParcelas: number;
  primeiroVencimento: string;
  periodicidade: Periodicidade;
  formaPagamento: FormaPagamento;
}

/** LojaResponseDTO (backend ainda vai ser feito) */
export interface LojaDetalhe {
  id: number;
  nome: string;
  tipo: 'VAREJO' | 'ATACADO';
  alteracoesNomeRestantes: number;
  limiteEstoqueBaixo: number;
}

/** ProdutoVendidoResponseDTO */
export interface ProdutoVendido {
  produtoId: number;
  nome: string;
  referencia: string;
  cor: string;
  quantidade: number;
  valorTotal: number;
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
  /** Soma de todos os tamanhos (pares) ou de fichas. */
  quantidadeTotal: number;
  /** Varejo: até 3 pares. Atacado: até 2 fichas. Calculado no backend. */
  estoqueBaixo: boolean;
}

/** EditarProdutoDTO */
export interface EdicaoProduto {
  referencia: string;
  nome: string;
  marca: string;
  modelo: string;
  cor: string;
  estoqueMinimo: number;
  descricao: string | null;
}

/** CadastroProdutoDTO */
export interface NovoProduto extends EdicaoProduto {
  lojaId: number;
}

interface NovoEstoque {
  produtoId: number;
  precoCusto: number;
  precoVenda: number;
}
/** CadastroEstoqueVarejoDTO: preços por par. */
export interface NovoEstoqueVarejo extends NovoEstoque {
  quantidadePorTamanho: { tamanho: string; quantidade: number }[];
}
/** CadastroEstoqueAtacadoDTO: preços por ficha. */
export interface NovoEstoqueAtacado extends NovoEstoque {
  ficha: string | null;
  quantidadeFichas: number;
}

/** EditarEstoqueDTO: varejo usa tamanho/quantidade; atacado usa ficha/quantidadeFichas. */
export interface EdicaoEstoque {
  produtoId: number;
  precoCusto: number;
  precoVenda: number;
  tamanho?: string;
  quantidade?: number;
  ficha?: string | null;
  quantidadeFichas?: number;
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
