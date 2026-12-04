import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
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
  protected readonly podeEditar = environment.recursosDaConta;

  protected readonly loja = signal<LojaDetalhe | null>(null);
  protected readonly editando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected novoNome = '';

  protected readonly restantes = computed(() => this.loja()?.alteracoesNomeRestantes ?? 0);
  protected readonly tipo = computed(() => ((this.loja()?.tipo ?? this.auth.tipoLoja()) === 'ATACADO' ? 'Atacado' : 'Varejo'));

  constructor() {
    effect((limpar) => {
      if (!this.sucesso()) return;
      const tempo = setTimeout(() => this.sucesso.set(null), 5000);
      limpar(() => clearTimeout(tempo));
    });
    const lojaId = this.auth.lojaId();
    if (this.podeEditar && lojaId) {
      this.api.loja(lojaId).subscribe({
        next: (l) => this.loja.set(l),
        error: (e) => this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os dados da loja.')),
      });
    }
  }

  protected editar(): void {
    this.novoNome = this.loja()?.nome ?? this.auth.nomeLoja() ?? '';
    this.erro.set(null);
    this.editando.set(true);
  }

  protected salvar(): void {
    const lojaId = this.auth.lojaId();
    const nome = this.novoNome.trim().replace(/\s+/g, ' ');
    if (!lojaId || this.salvando()) return;
    const problema = nome.length < 2 ? 'Informe o nome da loja.' : nome === this.loja()?.nome ? 'O nome é igual ao atual.' : null;
    this.erro.set(problema);
    if (problema) return;
    this.salvando.set(true);
    this.api.alterarNomeLoja(lojaId, nome).subscribe({
      next: (l) => {
        this.salvando.set(false);
        this.loja.set(l);
        this.auth.atualizarNomeLoja(l.nome);
        this.editando.set(false);
        this.sucesso.set('Nome da loja alterado.');
      },
      error: (e) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível alterar o nome da loja.'));
      },
    });
  }
}
