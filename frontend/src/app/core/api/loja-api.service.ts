import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Cliente, Divida, EdicaoEstoque, EdicaoProduto, EstoqueProduto, NovaDivida, NovaVenda, NovoCliente, NovoEstoqueAtacado, NovoEstoqueVarejo, LojaDetalhe, NovoProduto, Produto, ProdutoVendido, RenegociacaoDivida, Venda } from './dominio.models';

/** Acesso aos endpoints de domínio. Um método por endpoint do backend. */
@Injectable({ providedIn: 'root' })
export class LojaApi {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  vendas(lojaId: number): Observable<Venda[]> {
    return this.http.get<Venda[]>(`${this.api}/vendas`, { params: { lojaId } });
  }

  criarVenda(venda: NovaVenda): Observable<void> {
    return this.http.post<void>(`${this.api}/vendas/cadastro`, venda);
  }

  clientes(lojaId: number): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(`${this.api}/clientes`, { params: { lojaId } });
  }

  editarCliente(id: number, dados: { nome: string; email: string | null; telefone: string | null }): Observable<void> {
    return this.http.put<void>(`${this.api}/clientes/${id}`, dados);
  }

  excluirCliente(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/clientes/${id}`);
  }

  editarUsuario(usuarioId: number, nome: string): Observable<void> {
    return this.http.put<void>(`${this.api}/usuarios/${usuarioId}`, { nome });
  }

  produtosMaisVendidos(lojaId: number, inicio: string, fim: string): Observable<ProdutoVendido[]> {
    return this.http.get<ProdutoVendido[]>(`${this.api}/vendas/produtos-mais-vendidos`, { params: { lojaId, inicio, fim } });
  }

  cadastrarCliente(dados: NovoCliente): Observable<void> {
    return this.http.post<void>(`${this.api}/clientes/cadastro`, dados);
  }

  dividas(lojaId: number): Observable<Divida[]> {
    return this.http.get<Divida[]>(`${this.api}/dividas`, { params: { lojaId } });
  }

  buscarProdutos(termo: string): Observable<Produto[]> {
    return this.http.get<Produto[]>(`${this.api}/produtos/buscar`, { params: new HttpParams().set('termo', termo) });
  }

  produtos(lojaId: number): Observable<Produto[]> {
    return this.http.get<Produto[]>(`${this.api}/produtos/listar-produtos`, { params: { lojaId } });
  }

  /** O backend ainda responde sem corpo (null); passará a devolver o produto com o id. */
  cadastrarProduto(dados: NovoProduto): Observable<{ id: number } | null> {
    return this.http.post<{ id: number } | null>(`${this.api}/produtos/cadastro`, dados);
  }

  cadastrarEstoque(tipo: 'varejo' | 'atacado', dados: NovoEstoqueVarejo | NovoEstoqueAtacado): Observable<void> {
    return this.http.post<void>(`${this.api}/estoque/${tipo}`, dados);
  }

  editarProduto(id: number, dados: EdicaoProduto): Observable<void> {
    return this.http.put<void>(`${this.api}/produtos/${id}`, dados);
  }

  pagarParcela(parcelaId: number): Observable<void> {
    return this.http.put<void>(`${this.api}/dividas/parcelas/${parcelaId}/pagar`, null);
  }

  desfazerPagamento(parcelaId: number): Observable<void> {
    return this.http.put<void>(`${this.api}/dividas/parcelas/${parcelaId}/desfazer-pagamento`, null);
  }

  cancelarDivida(dividaId: number): Observable<void> {
    return this.http.put<void>(`${this.api}/dividas/${dividaId}/cancelar`, null);
  }

  reativarDivida(dividaId: number): Observable<void> {
    return this.http.put<void>(`${this.api}/dividas/${dividaId}/reativar`, null);
  }

  quitarDivida(dividaId: number): Observable<void> {
    return this.http.put<void>(`${this.api}/dividas/${dividaId}/pagar`, null);
  }

  renegociarDivida(dividaId: number, dados: RenegociacaoDivida): Observable<void> {
    return this.http.put<void>(`${this.api}/dividas/${dividaId}/renegociar`, dados);
  }

  cadastrarDivida(dados: NovaDivida): Observable<void> {
    return this.http.post<void>(`${this.api}/dividas/cadastro`, dados);
  }

  loja(lojaId: number): Observable<LojaDetalhe> {
    return this.http.get<LojaDetalhe>(`${this.api}/lojas/${lojaId}`);
  }

  alterarNomeLoja(lojaId: number, nome: string): Observable<LojaDetalhe> {
    return this.http.put<LojaDetalhe>(`${this.api}/lojas/${lojaId}/nome`, { nome });
  }

  alterarLimiteEstoque(lojaId: number, limiteEstoqueBaixo: number): Observable<LojaDetalhe> {
    return this.http.put<LojaDetalhe>(`${this.api}/lojas/${lojaId}/limite-estoque`, { limiteEstoqueBaixo });
  }

  alterarSenha(usuarioId: number, dados: { senhaAtual: string; novaSenha: string; confirmarSenha: string }): Observable<void> {
    return this.http.put<void>(`${this.api}/usuarios/${usuarioId}/senha`, dados);
  }

  excluirProduto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/produtos/${id}`);
  }

  editarEstoque(tipo: 'varejo' | 'atacado', dados: EdicaoEstoque): Observable<void> {
    return this.http.put<void>(`${this.api}/estoque/${tipo}`, dados);
  }

  estoqueDoProduto(produtoId: number): Observable<EstoqueProduto[]> {
    return this.http.get<EstoqueProduto[]>(`${this.api}/estoque/produto/${produtoId}`);
  }
}
