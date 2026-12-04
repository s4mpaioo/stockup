import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, Divida, FormaPagamento, Parcela, Periodicidade } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { FORMAS, PERIODICIDADES, brl, data, num } from '../../core/format';
import { environment } from '../../../environments/environment';
import { mensagemDeErro } from '../../core/http-error';
import { NotificacoesService } from '../../core/notificacoes.service';

type Situacao = 'PAGA' | 'PENDENTE' | 'ATRASADA';
type TipoAcao = 'receber' | 'desfazer' | 'quitar' | 'cancelar' | 'reativar';
type Filtro = 'abertas' | 'atrasadas' | 'quitadas' | 'canceladas' | 'todas';

interface LinhaParcela extends Parcela {
  situacao: Situacao;
  vencimento: string;
  pagamento: string | null;
}

interface Acao {
  tipo: TipoAcao;
  divida: LinhaDivida;
  parcela?: LinhaParcela;
}

interface LinhaDivida extends Divida {
  linhas: LinhaParcela[];
  falta: number;
  atrasado: number;
  situacao: Situacao;
}

const isoHoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dia = (iso: string) => data(iso).toLocaleDateString('pt-BR');

import { CampoNumero } from '../../shared/campo-numero/campo-numero';
import { CampoMoeda } from '../../shared/campo-moeda/campo-moeda';
@Component({
  selector: 'app-dividas',
  imports: [FormsModule, CampoNumero, CampoMoeda],
  templateUrl: './dividas.html',
  styleUrl: './dividas.css',
})
export class Dividas {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(NotificacoesService);

  protected readonly acoesNovas = environment.acoesNovasDeDivida;
  protected readonly formas = Object.entries(FORMAS) as [FormaPagamento, string][];
  protected readonly periodicidades = Object.entries(PERIODICIDADES) as [Periodicidade, string][];
  protected readonly fmt = { brl, num };
  protected readonly rotulos: Record<Situacao, string> = { PAGA: 'Paga', PENDENTE: 'Pendente', ATRASADA: 'Atrasada' };
  protected readonly tons: Record<Situacao, string> = { PAGA: 'ok', PENDENTE: 'aviso', ATRASADA: 'erro' };
  protected readonly filtros: { id: Filtro; rotulo: string }[] = [
    { id: 'abertas', rotulo: 'Em aberto' },
    { id: 'atrasadas', rotulo: 'Atrasadas' },
    { id: 'quitadas', rotulo: 'Quitadas' },
    { id: 'canceladas', rotulo: 'Canceladas' },
    { id: 'todas', rotulo: 'Todas' },
  ];

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly busca = signal('');
  protected readonly filtro = signal<Filtro>('abertas');
  protected readonly aberta = signal<number | null>(null);
  private readonly dividas = signal<LinhaDivida[]>([]);

  protected readonly resumo = computed(() => {
    const abertas = this.dividas().filter((d) => d.falta > 0 && !d.cancelada);
    return {
      falta: abertas.reduce((s, d) => s + d.falta, 0),
      atrasado: abertas.reduce((s, d) => s + d.atrasado, 0),
      clientes: new Set(abertas.map((d) => d.clienteId)).size,
    };
  });

  protected readonly visiveis = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const f = this.filtro();
    return this.dividas().filter(
      (d) =>
        (d.clienteNome ?? '').toLowerCase().includes(termo) &&
        (f === 'todas' ||
          (f === 'canceladas' && !!d.cancelada) ||
          (f === 'abertas' && !d.cancelada && d.situacao !== 'PAGA') ||
          (f === 'atrasadas' && !d.cancelada && d.situacao === 'ATRASADA') ||
          (f === 'quitadas' && !d.cancelada && d.situacao === 'PAGA')),
    );
  });

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly acao = signal<Acao | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erroAcao = signal<string | null>(null);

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
    this.erro.set(null);
    this.api.dividas(lojaId).subscribe({
      next: (lista) => {
        const ordem: Record<Situacao, number> = { ATRASADA: 0, PENDENTE: 1, PAGA: 2 };
        this.dividas.set(
          lista.map((d) => this.montar(d)).sort((a, b) => Number(!!a.cancelada) - Number(!!b.cancelada) || ordem[a.situacao] - ordem[b.situacao] || (a.clienteNome ?? '').localeCompare(b.clienteNome ?? '')),
        );
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar as dívidas.'));
        this.carregando.set(false);
      },
    });
  }

  private montar(d: Divida): LinhaDivida {
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const linhas = [...(d.parcelas ?? [])]
      .sort((a, b) => a.numero - b.numero)
      .map((p): LinhaParcela => {
        const venceu = p.statusParcela === 'ATRASADA' || data(p.dataVencimento) < hoje;
        return {
          ...p,
          situacao: p.statusParcela === 'PAGA' ? 'PAGA' : venceu ? 'ATRASADA' : 'PENDENTE',
          vencimento: dia(p.dataVencimento),
          pagamento: p.dataPagamento ? dia(p.dataPagamento) : null,
        };
      });
    const soma = (l: LinhaParcela[]) => l.reduce((s, p) => s + p.valor, 0);
    const atrasadas = linhas.filter((p) => p.situacao === 'ATRASADA');
    const abertas = linhas.filter((p) => p.situacao !== 'PAGA');
    return {
      ...d,
      linhas,
      falta: soma(abertas),
      atrasado: soma(atrasadas),
      situacao: atrasadas.length ? 'ATRASADA' : abertas.length ? 'PENDENTE' : 'PAGA',
    };
  }

  /** As parcelas são pagas em ordem: só a primeira em aberto pode ser marcada. */
  protected proxima(d: LinhaDivida): LinhaParcela | undefined {
    return d.linhas.find((p) => p.situacao !== 'PAGA');
  }

  protected pagas(d: LinhaDivida): number {
    return d.linhas.filter((p) => p.situacao === 'PAGA').length;
  }

  protected alternar(id: number): void {
    this.aberta.update((a) => (a === id ? null : id));
  }

  protected abrirAcao(tipo: TipoAcao, divida: LinhaDivida, parcela?: LinhaParcela): void {
    this.erroAcao.set(null);
    this.sucesso.set(null);
    this.acao.set({ tipo, divida, parcela });
    this.dialogo().nativeElement.showModal();
  }

  protected fechar(): void {
    if (!this.salvando()) this.dialogo().nativeElement.close();
  }

  protected aoCancelar(evento: Event): void {
    if (this.salvando()) evento.preventDefault();
  }

  protected confirmar(): void {
    const a = this.acao();
    if (!a || this.salvando()) return;
    const { divida: d, parcela: p } = a;
    const pedido =
      a.tipo === 'quitar'
        ? this.api.quitarDivida(d.dividaId)
        : a.tipo === 'cancelar'
          ? this.api.cancelarDivida(d.dividaId)
          : a.tipo === 'reativar'
            ? this.api.reativarDivida(d.dividaId)
            : a.tipo === 'desfazer'
              ? this.api.desfazerPagamento(p!.id)
              : this.api.pagarParcela(p!.id);
    const mensagem =
      a.tipo === 'quitar'
        ? `Dívida de ${d.clienteNome} quitada.`
        : a.tipo === 'cancelar'
          ? `Dívida de ${d.clienteNome} cancelada.`
          : a.tipo === 'reativar'
            ? `Dívida de ${d.clienteNome} reativada.`
            : a.tipo === 'desfazer'
          ? `Pagamento da parcela ${p!.numero} de ${d.clienteNome} desfeito.`
          : `Parcela ${p!.numero} de ${d.clienteNome} marcada como paga.`;
    this.salvando.set(true);
    this.erroAcao.set(null);
    pedido.subscribe({
      next: () => {
        this.salvando.set(false);
        this.dialogo().nativeElement.close();
        this.concluir(mensagem);
      },
      error: (e) => {
        this.salvando.set(false);
        this.erroAcao.set(mensagemDeErro(e, 'Não foi possível salvar.'));
        this.carregar();
      },
    });
  }

  private concluir(mensagem: string): void {
    this.sucesso.set(mensagem);
    this.carregar();
    this.avisos.atualizar();
  }

  // nova dívida, sem venda
  private readonly dialogoNova = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoNova');
  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly erroNova = signal<string | null>(null);
  protected nova = this.novaVazia();

  private novaVazia() {
    return {
      clienteId: null as number | null,
      valorTotal: null as number | null,
      quantidadeParcelas: 1 as number | null,
      primeiroVencimento: isoHoje(),
      periodicidade: 'MENSAL' as Periodicidade,
      formaPagamento: 'PIX' as FormaPagamento,
    };
  }

  protected abrirNova(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId) return;
    this.nova = this.novaVazia();
    this.erroNova.set(null);
    this.sucesso.set(null);
    this.dialogoNova().nativeElement.showModal();
    this.api.clientes(lojaId).subscribe({
      next: (lista) => this.clientes.set(lista.sort((a, b) => a.nome.localeCompare(b.nome))),
      error: (e) => this.erroNova.set(mensagemDeErro(e, 'Não foi possível carregar os clientes.')),
    });
  }

  protected fecharNova(): void {
    if (!this.salvando()) this.dialogoNova().nativeElement.close();
  }

  protected salvarNova(): void {
    const lojaId = this.auth.lojaId();
    const n = this.nova;
    if (!lojaId || this.salvando()) return;
    const problema = !n.clienteId
      ? 'Escolha o cliente.'
      : !n.valorTotal || n.valorTotal <= 0
        ? 'Informe um valor maior que zero.'
        : !n.quantidadeParcelas || !Number.isInteger(n.quantidadeParcelas) || n.quantidadeParcelas < 1
          ? 'Informe pelo menos uma parcela.'
          : !n.primeiroVencimento
            ? 'Informe o primeiro vencimento.'
            : null;
    this.erroNova.set(problema);
    if (problema) return;
    this.salvando.set(true);
    this.api
      .cadastrarDivida({
        ...n,
        clienteId: n.clienteId!,
        quantidadeParcelas: n.quantidadeParcelas!,
        lojaId,
        valorTotal: Math.round(n.valorTotal! * 100) / 100,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.dialogoNova().nativeElement.close();
          this.concluir('Dívida cadastrada.');
        },
        error: (e) => {
          this.salvando.set(false);
          this.erroNova.set(mensagemDeErro(e, 'Não foi possível cadastrar a dívida.'));
        },
      });
  }

  // mudar as parcelas que faltam
  private readonly dialogoRenegociar = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoRenegociar');
  protected readonly renegociando = signal<LinhaDivida | null>(null);
  protected readonly erroRenegociar = signal<string | null>(null);
  protected acordo = this.acordoVazio(0, 1);

  private acordoVazio(valorRestante: number, quantidadeParcelas: number) {
    return {
      valorRestante: valorRestante as number | null,
      quantidadeParcelas: quantidadeParcelas as number | null,
      primeiroVencimento: isoHoje(),
      periodicidade: 'MENSAL' as Periodicidade,
      formaPagamento: 'PIX' as FormaPagamento,
    };
  }

  protected abrirRenegociar(d: LinhaDivida): void {
    const proxima = this.proxima(d);
    const acordo = this.acordoVazio(d.falta, d.linhas.length - this.pagas(d));
    acordo.periodicidade = d.periodicidade ?? 'MENSAL';
    if (proxima && proxima.situacao === 'PENDENTE') acordo.primeiroVencimento = proxima.dataVencimento;
    this.acordo = acordo;
    this.erroRenegociar.set(null);
    this.sucesso.set(null);
    this.renegociando.set(d);
    this.dialogoRenegociar().nativeElement.showModal();
  }

  protected fecharRenegociar(): void {
    if (!this.salvando()) this.dialogoRenegociar().nativeElement.close();
  }

  /** Resultado do novo acordo. A sobra dos centavos vai na primeira parcela. */
  protected previa(d: LinhaDivida) {
    const total = Math.round((this.acordo.valorRestante ?? 0) * 100);
    const n = this.acordo.quantidadeParcelas ?? 0;
    if (total <= 0 || !Number.isInteger(n) || n < 1 || total < n) return null;
    const demais = Math.floor(total / n);
    return {
      n,
      primeira: (total - demais * (n - 1)) / 100,
      demais: demais / 100,
      diferenca: (total - Math.round(d.falta * 100)) / 100,
    };
  }

  protected absoluto(v: number): number {
    return Math.abs(v);
  }

  protected salvarRenegociacao(): void {
    const d = this.renegociando();
    if (!d || this.salvando()) return;
    const a = this.acordo;
    const problema = !this.previa(d)
      ? 'Informe um valor e um número de parcelas válidos.'
      : !a.primeiroVencimento
        ? 'Informe o primeiro vencimento.'
        : a.primeiroVencimento < isoHoje()
          ? 'O primeiro vencimento não pode estar no passado.'
          : null;
    this.erroRenegociar.set(problema);
    if (problema) return;
    this.salvando.set(true);
    this.api
      .renegociarDivida(d.dividaId, {
        ...a,
        valorRestante: Math.round(a.valorRestante! * 100) / 100,
        quantidadeParcelas: a.quantidadeParcelas!,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.dialogoRenegociar().nativeElement.close();
          this.concluir(`Parcelas de ${d.clienteNome} alteradas.`);
        },
        error: (e) => {
          this.salvando.set(false);
          this.erroRenegociar.set(mensagemDeErro(e, 'Não foi possível mudar as parcelas.'));
        },
      });
  }
}
