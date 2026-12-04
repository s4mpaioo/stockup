import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { baixarCsv } from '../../core/conta/exportar';
import { OPCOES_DIAS_AVISO, PreferenciasService } from '../../core/conta/preferencias.service';
import { FORMAS, STATUS_VENDA, data } from '../../core/format';
import { mensagemDeErro } from '../../core/http-error';
import { TemaService } from '../../core/tema.service';
import { SENHA_MIN } from '../../shared/validators';
import { CampoNumero } from '../../shared/campo-numero/campo-numero';
import { NotificacoesService } from '../../core/notificacoes.service';

const diaBr = (iso: string | null) => (iso ? data(iso).toLocaleDateString('pt-BR') : '');

@Component({
  selector: 'app-configuracoes',
  imports: [FormsModule, CampoNumero],
  templateUrl: './configuracoes.html',
  host: { '[class.sem-conta]': '!recursosDaConta' },
  styleUrl: './configuracoes.css',
})
export class Configuracoes {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(NotificacoesService);
  protected readonly tema = inject(TemaService);
  protected readonly preferencias = inject(PreferenciasService);
  protected readonly opcoesDias = OPCOES_DIAS_AVISO;
  protected readonly recursosDaConta = environment.recursosDaConta;
  protected readonly senhaMin = SENHA_MIN;
  protected readonly atacado = computed(() => this.auth.tipoLoja() === 'ATACADO');

  protected readonly sucesso = signal<string | null>(null);

  protected readonly limite = signal<number | null>(null);
  protected readonly salvandoLimite = signal(false);
  protected readonly erroLimite = signal<string | null>(null);

  protected senha = { senhaAtual: '', novaSenha: '', confirmarSenha: '' };
  protected readonly salvandoSenha = signal(false);
  protected readonly erroSenha = signal<string | null>(null);

  protected readonly exportando = signal(false);
  protected readonly erroExportar = signal<string | null>(null);

  constructor() {
    effect((limpar) => {
      if (!this.sucesso()) return;
      const tempo = setTimeout(() => this.sucesso.set(null), 3000);
      limpar(() => clearTimeout(tempo));
    });
    const lojaId = this.auth.lojaId();
    if (this.recursosDaConta && lojaId) {
      this.api.loja(lojaId).subscribe({ next: (l) => this.limite.set(l.limiteEstoqueBaixo) });
    }
  }

  protected escolherDias(dias: number): void {
    this.preferencias.definirDiasAviso(dias);
    this.avisos.atualizar();
  }

  protected salvarLimite(): void {
    const lojaId = this.auth.lojaId();
    const v = this.limite();
    if (!lojaId || this.salvandoLimite()) return;
    const problema = v === null || !Number.isInteger(v) || v < 0 ? 'Informe um número inteiro, a partir de zero.' : null;
    this.erroLimite.set(problema);
    if (problema) return;
    this.salvandoLimite.set(true);
    this.api.alterarLimiteEstoque(lojaId, v!).subscribe({
      next: (l) => {
        this.salvandoLimite.set(false);
        this.limite.set(l.limiteEstoqueBaixo);
        this.sucesso.set('Limite de estoque baixo salvo.');
        this.avisos.atualizar();
      },
      error: (e) => {
        this.salvandoLimite.set(false);
        this.erroLimite.set(mensagemDeErro(e, 'Não foi possível salvar o limite.'));
      },
    });
  }

  protected salvarSenha(): void {
    const usuarioId = this.auth.usuario()?.id;
    const s = this.senha;
    if (!usuarioId || this.salvandoSenha()) return;
    const problema = !s.senhaAtual
      ? 'Informe a senha atual.'
      : s.novaSenha.length < SENHA_MIN
        ? `A nova senha precisa ter pelo menos ${SENHA_MIN} caracteres.`
        : s.novaSenha !== s.confirmarSenha
          ? 'As senhas não coincidem.'
          : null;
    this.erroSenha.set(problema);
    if (problema) return;
    this.salvandoSenha.set(true);
    this.api.alterarSenha(usuarioId, s).subscribe({
      next: () => {
        this.salvandoSenha.set(false);
        this.senha = { senhaAtual: '', novaSenha: '', confirmarSenha: '' };
        this.sucesso.set('Senha alterada.');
      },
      error: (e) => {
        this.salvandoSenha.set(false);
        this.erroSenha.set(mensagemDeErro(e, 'Não foi possível alterar a senha.'));
      },
    });
  }

  protected exportar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId || this.exportando()) return;
    this.exportando.set(true);
    this.erroExportar.set(null);
    forkJoin({ vendas: this.api.vendas(lojaId), dividas: this.api.dividas(lojaId) }).subscribe({
      next: ({ vendas, dividas }) => {
        const hoje = new Date().toISOString().slice(0, 10);
        baixarCsv(
          `stockup-vendas-${hoje}.csv`,
          ['Nº', 'Data', 'Cliente', 'Pagamento', 'Parcelas', 'Desconto', 'Total', 'Lucro', 'Status'],
          vendas.map((v) => [
            v.id,
            data(v.dataVenda).toLocaleString('pt-BR'),
            v.clienteNome ?? 'Consumidor final',
            FORMAS[v.formaPagamento] ?? v.formaPagamento,
            v.quantidadeParcelas,
            v.desconto ?? 0,
            v.valorTotal,
            v.lucro ?? 0,
            STATUS_VENDA[v.status]?.rotulo ?? v.status,
          ]),
        );
        baixarCsv(
          `stockup-dividas-${hoje}.csv`,
          ['Dívida', 'Cliente', 'Parcela', 'Valor', 'Vencimento', 'Status', 'Pago em', 'Venda'],
          dividas.flatMap((d) =>
            (d.parcelas ?? []).map((p) => [
              d.dividaId,
              d.clienteNome,
              `${p.numero}/${d.quantidadeParcelas}`,
              p.valor,
              diaBr(p.dataVencimento),
              p.statusParcela,
              diaBr(p.dataPagamento),
              d.vendaId ?? '',
            ]),
          ),
        );
        this.exportando.set(false);
        this.sucesso.set('Planilhas baixadas.');
      },
      error: (e) => {
        this.exportando.set(false);
        this.erroExportar.set(mensagemDeErro(e, 'Não foi possível exportar os dados.'));
      },
    });
  }
}
