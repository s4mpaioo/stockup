import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CadastroRequest,
  CodigoRequest,
  LoginRequest,
  LojaConfigurada,
  NovaSenhaRequest,
  UsuarioLogado,
} from './auth.models';

const STORAGE_KEY = 'stockup.usuario';
/** Loja informada manualmente, por usuário (provisório, ver `lojaId`). */
const chaveLoja = (usuarioId: number) => `stockup.loja.${usuarioId}`;

/**
 * Fonte única da verdade sobre autenticação.
 *
 * - O estado do usuário fica num `signal`, então qualquer componente que leia
 *   `usuario()` ou `logado()` é atualizado sozinho ao entrar/sair.
 * - "Manter conectado" decide o armazenamento: localStorage sobrevive ao
 *   fechar o navegador; sessionStorage some ao fechar a aba.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/usuarios`;

  private readonly _usuario = signal<UsuarioLogado | null>(this.lerSessao());
  readonly usuario = this._usuario.asReadonly();
  readonly logado = computed(() => this._usuario() !== null);
  readonly token = computed(() => this._usuario()?.token ?? null);

  /**
   * Loja do usuário.
   *
   * O LoginResponseDTO do backend ainda não traz lojaId, nomeLoja e tipoLoja.
   * Enquanto isso, a loja é informada uma vez na tela "Configurar loja" e fica
   * salva no navegador. Quando o backend passar a enviar esses campos no login,
   * eles têm prioridade e a configuração manual deixa de ser usada — sem
   * precisar mudar nenhuma tela.
   */
  private readonly _lojaConfigurada = signal<LojaConfigurada | null>(this.lerLoja(this._usuario()));
  readonly lojaVemDoBackend = computed(() => this._usuario()?.lojaId != null);
  readonly lojaId = computed(() => this._usuario()?.lojaId ?? this._lojaConfigurada()?.lojaId ?? null);
  readonly tipoLoja = computed(() => this._usuario()?.tipoLoja ?? this._lojaConfigurada()?.tipoLoja ?? null);
  readonly nomeLoja = computed(() => this._usuario()?.nomeLoja ?? this._lojaConfigurada()?.nomeLoja ?? null);

  configurarLoja(loja: LojaConfigurada): void {
    const usuario = this._usuario();
    if (!usuario) return;
    try {
      localStorage.setItem(chaveLoja(usuario.id), JSON.stringify(loja));
    } catch {
      /* storage bloqueado: segue só em memória */
    }
    this._lojaConfigurada.set(loja);
  }

  login(dados: LoginRequest, manterConectado: boolean): Observable<UsuarioLogado> {
    return this.http
      .post<UsuarioLogado>(`${this.base}/login`, dados)
      .pipe(tap((usuario) => this.salvarSessao(usuario, manterConectado)));
  }

  cadastrar(dados: CadastroRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/cadastro`, dados);
  }

  verificarEmail(dados: CodigoRequest): Observable<string> {
    return this.http.post(`${this.base}/verificar-email`, dados, { responseType: 'text' });
  }

  /** Passo 1 da recuperação: envia o código para o e-mail. */
  solicitarRecuperacao(email: string): Observable<string> {
    return this.http.post(`${this.base}/redefinir-senha`, { email }, { responseType: 'text' });
  }

  /** Passo 2: confere o código antes de pedir a nova senha. */
  validarCodigo(dados: CodigoRequest): Observable<string> {
    return this.http.post(`${this.base}/validar-codigo`, dados, { responseType: 'text' });
  }

  /** Passo 3: grava a nova senha. */
  definirNovaSenha(dados: NovaSenhaRequest): Observable<string> {
    return this.http.post(`${this.base}/nova-senha`, dados, { responseType: 'text' });
  }

  /** Atualiza o nome do usuário guardado na sessão, depois que o backend confirmar. */
  atualizarNome(nome: string): void {
    this.atualizarSessao({ nome });
  }

  /** Atualiza o nome da loja guardado na sessão, depois que o backend confirmar. */
  atualizarNomeLoja(nome: string): void {
    this.atualizarSessao({ nomeLoja: nome });
  }

  private atualizarSessao(mudanca: Partial<UsuarioLogado>): void {
    const usuario = this._usuario();
    if (!usuario) return;
    const atualizado = { ...usuario, ...mudanca };
    this._usuario.set(atualizado);
    this.storage((s) => {
      if (s.getItem(STORAGE_KEY)) s.setItem(STORAGE_KEY, JSON.stringify(atualizado));
    });
  }

  logout(): Observable<string> {
    return this.http
      .post(`${this.base}/logout`, {}, { responseType: 'text' })
      .pipe(finalize(() => this.encerrarSessao()));
  }

  /** Limpa a sessão local sem chamar o backend (ex.: token expirado). */
  encerrarSessao(): void {
    this._usuario.set(null);
    this._lojaConfigurada.set(null);
    this.storage((s) => s.removeItem(STORAGE_KEY));
  }

  private salvarSessao(usuario: UsuarioLogado, manterConectado: boolean): void {
    this.encerrarSessao();
    const destino = manterConectado ? localStorage : sessionStorage;
    try {
      destino.setItem(STORAGE_KEY, JSON.stringify(usuario));
    } catch {
      /* navegação privada ou storage bloqueado: segue só em memória */
    }
    this._usuario.set(usuario);
    // a configuração de loja fica guardada por usuário: quem já configurou não precisa repetir
    this._lojaConfigurada.set(this.lerLoja(usuario));
  }

  private lerLoja(usuario: UsuarioLogado | null): LojaConfigurada | null {
    if (!usuario) return null;
    try {
      const bruto = localStorage.getItem(chaveLoja(usuario.id));
      return bruto ? (JSON.parse(bruto) as LojaConfigurada) : null;
    } catch {
      return null;
    }
  }

  private lerSessao(): UsuarioLogado | null {
    for (const s of [sessionStorage, localStorage]) {
      try {
        const bruto = s.getItem(STORAGE_KEY);
        if (bruto) return JSON.parse(bruto) as UsuarioLogado;
      } catch {
        /* ignora storage indisponível ou JSON corrompido */
      }
    }
    return null;
  }

  private storage(acao: (s: Storage) => void): void {
    for (const s of [sessionStorage, localStorage]) {
      try {
        acao(s);
      } catch {
        /* ignora */
      }
    }
  }
}
