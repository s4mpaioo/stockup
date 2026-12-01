import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/http-error';
import { PasswordField } from '../../../shared/password-field/password-field';
import { CODIGO_TAMANHO, SENHA_MIN, normalizarCodigo, senhasIguais } from '../../../shared/validators';

type Passo = 'email' | 'codigo' | 'nova-senha';

/**
 * Recuperação em 3 passos, espelhando a API:
 * 1) /redefinir-senha (envia código)  2) /validar-codigo  3) /nova-senha
 * Um único componente guarda e-mail e código entre os passos.
 */
@Component({
  selector: 'app-recuperar-senha',
  imports: [ReactiveFormsModule, RouterLink, PasswordField],
  templateUrl: './recuperar-senha.html',
  styleUrl: './recuperar-senha.css',
})
export class RecuperarSenha {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly tamanho = CODIGO_TAMANHO;
  protected readonly senhaMin = SENHA_MIN;

  protected readonly passo = signal<Passo>('email');
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly info = signal<string | null>(null);

  protected readonly emailForm = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  protected readonly codigoForm = this.fb.group({ codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]] });
  protected readonly senhaForm = this.fb.group(
    {
      novaSenha: ['', [Validators.required, Validators.minLength(SENHA_MIN)]],
      confirmarSenha: ['', Validators.required],
    },
    { validators: senhasIguais('novaSenha', 'confirmarSenha') },
  );

  protected get email(): string {
    return this.emailForm.controls.email.value.trim().toLowerCase();
  }

  protected tocadoInvalido(c: { invalid: boolean; touched: boolean; dirty: boolean }): boolean {
    return c.invalid && (c.touched || c.dirty);
  }

  protected confirmacaoInvalida(): boolean {
    const c = this.senhaForm.controls.confirmarSenha;
    return (c.touched || c.dirty) && (c.invalid || this.senhaForm.hasError('senhasDiferentes'));
  }

  protected aoDigitarCodigo(evento: Event): void {
    const el = evento.target as HTMLInputElement;
    const limpo = normalizarCodigo(el.value);
    if (limpo !== el.value) el.value = limpo;
    this.codigoForm.controls.codigo.setValue(limpo);
  }

  /** Passo 1 (e "reenviar código"). */
  protected enviarCodigo(reenvio = false): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    this.iniciar();
    this.auth.solicitarRecuperacao(this.email).subscribe({
      next: () => {
        this.enviando.set(false);
        this.info.set(reenvio ? 'Enviamos um novo código para o seu e-mail.' : null);
        this.codigoForm.reset();
        this.passo.set('codigo');
      },
      error: (e) => this.falhar(e, 'Não encontramos uma conta com esse e-mail.'),
    });
  }

  /** Passo 2. */
  protected validarCodigo(): void {
    if (this.codigoForm.invalid) {
      this.codigoForm.markAllAsTouched();
      return;
    }
    this.iniciar();
    this.auth.validarCodigo({ email: this.email, codigo: this.codigoForm.controls.codigo.value }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.passo.set('nova-senha');
      },
      error: (e) => this.falhar(e, 'Código inválido ou expirado.'),
    });
  }

  /** Passo 3. */
  protected salvarSenha(): void {
    if (this.senhaForm.invalid) {
      this.senhaForm.markAllAsTouched();
      return;
    }
    this.iniciar();
    const { novaSenha, confirmarSenha } = this.senhaForm.getRawValue();
    this.auth
      .definirNovaSenha({ email: this.email, codigo: this.codigoForm.controls.codigo.value, novaSenha, confirmarSenha })
      .subscribe({
        next: () => this.router.navigate(['/login'], { queryParams: { senhaAlterada: 1, email: this.email } }),
        error: (e) => this.falhar(e, 'Não foi possível alterar a senha. Solicite um novo código.'),
      });
  }

  protected voltarParaEmail(): void {
    this.erro.set(null);
    this.info.set(null);
    this.passo.set('email');
  }

  private iniciar(): void {
    this.erro.set(null);
    this.info.set(null);
    this.enviando.set(true);
  }

  private falhar(e: unknown, padrao: string): void {
    this.enviando.set(false);
    this.erro.set(mensagemDeErro(e, padrao));
  }
}
