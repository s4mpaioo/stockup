import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Cliente, Divida, EstoqueProduto, NovaVenda, Produto, Venda } from './dominio.models';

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

  dividas(lojaId: number): Observable<Divida[]> {
    return this.http.get<Divida[]>(`${this.api}/dividas`, { params: { lojaId } });
  }

  buscarProdutos(termo: string): Observable<Produto[]> {
    return this.http.get<Produto[]>(`${this.api}/produtos/buscar`, { params: new HttpParams().set('termo', termo) });
  }

  estoqueDoProduto(produtoId: number): Observable<EstoqueProduto[]> {
    return this.http.get<EstoqueProduto[]>(`${this.api}/estoque/produto/${produtoId}`);
  }
}
