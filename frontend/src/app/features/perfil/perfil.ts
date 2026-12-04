import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, concat, last } from 'rxjs';
import { LojaDetalhe } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http-error';

@Component({
  selector: 'app-perfil',
  imports: [FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil {
  private readonly api = inject(LojaApi);
  protected readonly auth = inject(AuthService);

  protected readonly loja = signal<LojaDetalhe | null>(null);
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected nome = this.auth.usuario()?.nome ?? '';
  protected nomeLoja = this.auth.nomeLoja() ?? '';

  constructor() {
    effect((limpar) => {
      if (!this.sucesso()) return;
      const tempo = setTimeout(() => this.sucesso.set(null), 3000);
      limpar(() => clearTimeout(tempo));
    });
    const lojaId = this.auth.lojaId();
    if (!lojaId) return;
    this.api.loja(lojaId).subscribe({
      next: (l) => {
        this.loja.set(l);
        this.nomeLoja = l.nome;
        this.carregando.set(false);
      },
      error: (e) => {
        this.carregando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os dados da loja.'));
      },
    });
  }

  protected iniciais(): string {
    return (this.auth.usuario()?.nome ?? '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  protected tipo(): string {
    return (this.loja()?.tipo ?? this.auth.tipoLoja()) === 'ATACADO' ? 'Atacado' : 'Varejo';
  }

  protected restantes(): number {
    return this.loja()?.alteracoesNomeRestantes ?? 0;
  }

  protected salvar(): void {
    const usuario = this.auth.usuario();
    const loja = this.loja();
    if (!usuario || !loja || this.salvando()) return;
    const nome = this.nome.trim().replace(/\s+/g, ' ');
    const nomeLoja = this.nomeLoja.trim().replace(/\s+/g, ' ');
    const mudouNome = nome !== usuario.nome;
    const mudouLoja = nomeLoja !== loja.nome;

    const problema = !/(\p{L}.*){3}/u.test(nome)
      ? 'Seu nome precisa ter pelo menos 3 letras.'
      : !nomeLoja
        ? 'Informe o nome da loja.'
        : !mudouNome && !mudouLoja
          ? 'Nada foi alterado.'
          : null;
    this.erro.set(problema);
    if (problema) return;

    const pedidos: Observable<unknown>[] = [];
    if (mudouNome) pedidos.push(this.api.editarUsuario(usuario.id, nome));
    if (mudouLoja) pedidos.push(this.api.alterarNomeLoja(loja.id, nomeLoja));
    this.salvando.set(true);
    concat(...pedidos)
      .pipe(last())
      .subscribe({
        next: () => {
          this.salvando.set(false);
          if (mudouNome) this.auth.atualizarNome(nome);
          let mensagem = 'Dados salvos.';
          if (mudouLoja) {
            const resta = loja.alteracoesNomeRestantes - 1;
            this.loja.set({ ...loja, nome: nomeLoja, alteracoesNomeRestantes: resta });
            this.auth.atualizarNomeLoja(nomeLoja);
            mensagem =
              resta === 1
                ? 'Dados salvos. Você só poderá alterar o nome da loja mais 1 vez.'
                : 'Dados salvos. Você não poderá mais alterar o nome da loja.';
          }
          this.sucesso.set(mensagem);
        },
        error: (e) => {
          this.salvando.set(false);
          this.erro.set(mensagemDeErro(e, 'Não foi possível salvar.'));
          this.api.loja(loja.id).subscribe({ next: (l) => this.loja.set(l) });
        },
      });
  }
}
