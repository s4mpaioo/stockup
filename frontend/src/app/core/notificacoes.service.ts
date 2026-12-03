import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { LojaApi } from './api/loja-api.service';
import { AuthService } from './auth/auth.service';
import { brl, data, num } from './format';

export interface Notificacao {
  id: string;
  tipo: 'estoque' | 'zerado' | 'atraso';
  titulo: string;
  texto: string;
  rota: string;
}

/** Avisos montados a partir dos produtos e das parcelas da loja. */
@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);

  private readonly lista = signal<Notificacao[]>([]);
  private readonly lidas = signal<string[]>([]);
  readonly itens = this.lista.asReadonly();
  readonly falhou = signal(false);
  readonly naoLidas = computed(() => this.lista().filter((n) => !this.lidas().includes(n.id)).length);

  foiLida(id: string): boolean {
    return this.lidas().includes(id);
  }

  atualizar(): void {
    const lojaId = this.auth.lojaId();
    const chave = this.chave();
    if (!lojaId) return;
    this.lidas.set(this.lerLidas());
    forkJoin({
      produtos: this.api.produtos(lojaId).pipe(catchError(() => of(null))),
      dividas: this.api.dividas(lojaId).pipe(catchError(() => of(null))),
    }).subscribe(({ produtos, dividas }) => {
      if (this.chave() !== chave) return;
      this.falhou.set(!produtos || !dividas);
      const unidade = this.auth.tipoLoja() === 'ATACADO' ? 'ficha(s)' : 'par(es)';
      const estoque = (produtos ?? [])
        .filter((p) => p.estoqueBaixo)
        .sort((a, b) => a.quantidadeTotal - b.quantidadeTotal)
        .map((p): Notificacao => ({
          id: `estoque-${p.id}-${p.quantidadeTotal}`,
          tipo: p.quantidadeTotal === 0 ? 'zerado' : 'estoque',
          titulo: p.quantidadeTotal === 0 ? 'Produto sem estoque' : 'Estoque baixo',
          texto: `${p.nome} · ${p.referencia.toUpperCase()} · ${num(p.quantidadeTotal)} ${unidade}`,
          rota: '/app/produtos',
        }));
      const agora = new Date();
      const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
      const atrasos = (dividas ?? []).flatMap((d) =>
        (d.parcelas ?? [])
          .filter((p) => p.statusParcela !== 'PAGA' && (p.statusParcela === 'ATRASADA' || data(p.dataVencimento) < hoje))
          .map((p): Notificacao => ({
            id: `parcela-${p.id}`,
            tipo: 'atraso',
            titulo: 'Parcela atrasada',
            texto: `${d.clienteNome} · parcela ${p.numero}/${d.quantidadeParcelas} · ${brl(p.valor)}`,
            rota: '/app/dividas',
          })),
      );
      this.lista.set([...atrasos, ...estoque]);
    });
  }

  marcarTodas(): void {
    this.lidas.set(this.lista().map((n) => n.id));
    try {
      localStorage.setItem(this.chave(), JSON.stringify(this.lidas()));
    } catch {
      /* storage bloqueado: vale só até recarregar */
    }
  }

  private chave(): string {
    return `stockup.lidas.${this.auth.usuario()?.id}.${this.auth.lojaId()}`;
  }

  private lerLidas(): string[] {
    try {
      const lido: unknown = JSON.parse(localStorage.getItem(this.chave()) ?? '[]');
      return Array.isArray(lido) ? lido : [];
    } catch {
      return [];
    }
  }
}
