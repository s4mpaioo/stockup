import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http-error';
import { TELEFONE, formatarTelefone } from '../../shared/validators';

@Component({
  selector: 'app-clientes',
  imports: [FormsModule],
  templateUrl: './clientes.html',
  styleUrl: './clientes.css',
})
export class Clientes {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly busca = signal('');
  private readonly clientes = signal<Cliente[]>([]);
  protected readonly visiveis = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.clientes().filter((c) => [c.nome, c.email, c.telefone].some((t) => t?.toLowerCase().includes(termo)));
  });

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly fmtTelefone = formatarTelefone;
  /** null = cadastrar; preenchido = editar esse cliente. */
  protected readonly editando = signal<Cliente | null>(null);
  protected readonly excluindo = signal<Cliente | null>(null);
  private readonly dialogoExcluir = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoExcluir');
  protected dados = { nome: '', email: '', telefone: '' };
  protected readonly salvando = signal(false);
  protected readonly erroCadastro = signal<string | null>(null);

  constructor() {
    effect((limpar) => {
      if (!this.sucesso()) return;
      const tempo = setTimeout(() => this.sucesso.set(null), 3000);
      limpar(() => clearTimeout(tempo));
    });
    this.carregar();
  }

  protected carregar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId) return;
    this.carregando.set(true);
    this.erro.set(null);
    this.api.clientes(lojaId).subscribe({
      next: (lista) => {
        this.clientes.set(lista.sort((a, b) => a.nome.localeCompare(b.nome)));
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os clientes.'));
        this.carregando.set(false);
      },
    });
  }

  protected novo(): void {
    this.editando.set(null);
    this.dados = { nome: '', email: '', telefone: '' };
    this.erroCadastro.set(null);
    this.sucesso.set(null);
    this.dialogo().nativeElement.showModal();
  }

  protected fechar(): void {
    if (!this.salvando()) this.dialogo().nativeElement.close();
  }

  protected aoCancelar(evento: Event): void {
    if (this.salvando()) evento.preventDefault();
  }

  protected salvar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId || this.salvando()) return;
    const nome = this.dados.nome.trim();
    const email = this.dados.email.trim();
    const telefone = this.dados.telefone.trim();
    const problema = !nome
      ? 'Informe o nome do cliente.'
      : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? 'Informe um e-mail válido.'
        : telefone && !TELEFONE.test(telefone)
          ? 'Informe um telefone válido, com DDD. Exemplo: (62) 98564-3715.'
          : null;
    this.erroCadastro.set(problema);
    if (problema) return;

    this.salvando.set(true);
    const editando = this.editando();
    const dados = { nome, email: email || null, telefone: telefone ? formatarTelefone(telefone) : null };
    const pedido = editando ? this.api.editarCliente(editando.id, dados) : this.api.cadastrarCliente({ ...dados, lojaId });
    pedido.subscribe({
      next: () => {
        this.salvando.set(false);
        this.sucesso.set(editando ? `${nome}: cliente atualizado.` : `${nome}: cliente cadastrado.`);
        this.dialogo().nativeElement.close();
        this.carregar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.erroCadastro.set(mensagemDeErro(e, editando ? 'Não foi possível salvar o cliente.' : 'Não foi possível cadastrar o cliente.'));
      },
    });
  }

  protected editar(c: Cliente): void {
    this.editando.set(c);
    this.dados = { nome: c.nome, email: c.email ?? '', telefone: c.telefone ? formatarTelefone(c.telefone) : '' };
    this.erroCadastro.set(null);
    this.sucesso.set(null);
    this.dialogo().nativeElement.showModal();
  }

  /** Mostra o telefone formatado ao sair do campo. */
  protected formatarCampoTelefone(): void {
    if (TELEFONE.test(this.dados.telefone.trim())) this.dados.telefone = formatarTelefone(this.dados.telefone);
  }

  protected pedirExclusao(c: Cliente): void {
    this.erroCadastro.set(null);
    this.sucesso.set(null);
    this.excluindo.set(c);
    this.dialogoExcluir().nativeElement.showModal();
  }

  protected fecharExclusao(): void {
    if (!this.salvando()) this.dialogoExcluir().nativeElement.close();
  }

  protected excluir(): void {
    const c = this.excluindo();
    if (!c || this.salvando()) return;
    this.salvando.set(true);
    this.api.excluirCliente(c.id).subscribe({
      next: () => {
        this.salvando.set(false);
        this.dialogoExcluir().nativeElement.close();
        this.sucesso.set(`${c.nome}: cliente excluído.`);
        this.carregar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.erroCadastro.set(mensagemDeErro(e, 'Não foi possível excluir o cliente.'));
      },
    });
  }
}
