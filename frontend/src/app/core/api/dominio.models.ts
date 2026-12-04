export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'CREDITO_A_VISTA' | 'CREDITO_PARCELADO' | 'DEBITO' | 'BOLETO';
export type Periodicidade = 'SEMANAL' | 'QUINZENAL' | 'MENSAL';
export type StatusVenda = 'CONCLUIDA' | 'PENDENTE' | 'CANCELADA' | 'ESTORNADA';
export type StatusParcela = 'PENDENTE' | 'PAGA' | 'ATRASADA';
export type StatusProduto = 'EM_ESTOQUE' | 'ESGOTADO';
export type TipoEstoque = 'PAR' | 'FICHA';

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

export interface Cliente {
  id: number;
  nome: string;
  email: string | null;
  telefone: string | null;
  lojaId: number;
}

export interface NovoCliente {
  nome: string;
  email: string | null;
  telefone: string | null;
  lojaId: number;
}

export interface Parcela {
  id: number;
  numero: number;
  valor: number;
  dataVencimento: string;
  statusParcela: StatusParcela;
  dividaId: number;
  dataPagamento: string | null;
}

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

export interface NovaDivida {
  clienteId: number;
  lojaId: number;
  valorTotal: number;
  quantidadeParcelas: number;
  primeiroVencimento: string;
  periodicidade: Periodicidade;
  formaPagamento: FormaPagamento;
}

export interface RenegociacaoDivida {
  valorRestante: number;
  quantidadeParcelas: number;
  primeiroVencimento: string;
  periodicidade: Periodicidade;
  formaPagamento: FormaPagamento;
}

export interface LojaDetalhe {
  id: number;
  nome: string;
  tipo: 'VAREJO' | 'ATACADO';
  alteracoesNomeRestantes: number;
  limiteEstoqueBaixo: number;
}

export interface ProdutoVendido {
  produtoId: number;
  nome: string;
  referencia: string;
  cor: string;
  quantidade: number;
  valorTotal: number;
}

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
  quantidadeTotal: number;
  estoqueBaixo: boolean;
}

export interface EdicaoProduto {
  referencia: string;
  nome: string;
  marca: string;
  modelo: string;
  cor: string;
  estoqueMinimo: number;
  descricao: string | null;
}

export interface NovoProduto extends EdicaoProduto {
  lojaId: number;
}

interface NovoEstoque {
  produtoId: number;
  precoCusto: number;
  precoVenda: number;
}
export interface NovoEstoqueVarejo extends NovoEstoque {
  quantidadePorTamanho: { tamanho: string; quantidade: number }[];
}
export interface NovoEstoqueAtacado extends NovoEstoque {
  ficha: string | null;
  quantidadeFichas: number;
}

export interface EdicaoEstoque {
  produtoId: number;
  precoCusto: number;
  precoVenda: number;
  tamanho?: string;
  quantidade?: number;
  ficha?: string | null;
  quantidadeFichas?: number;
}

export interface EstoqueTamanho {
  id?: number;
  tamanho: string;
  quantidade: number;
}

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
