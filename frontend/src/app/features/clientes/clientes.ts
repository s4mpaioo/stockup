import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http-error';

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
  protected dados = { nome: '', email: '', telefone: '' };
  protected readonly salvando = signal(false);
  protected readonly erroCadastro = signal<string | null>(null);

  constructor() {
    effect((limpar) => {
      if (!this.sucesso()) return;
      const tempo = setTimeout(() => this.sucesso.set(null), 5000);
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
        : null;
    this.erroCadastro.set(problema);
    if (problema) return;

    this.salvando.set(true);
    this.api.cadastrarCliente({ nome, email: email || null, telefone: telefone || null, lojaId }).subscribe({
      next: () => {
        this.salvando.set(false);
        this.sucesso.set(`${nome}: cliente cadastrado.`);
        this.dialogo().nativeElement.close();
        this.carregar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.erroCadastro.set(mensagemDeErro(e, 'Não foi possível cadastrar o cliente.'));
      },
    });
  }
}
