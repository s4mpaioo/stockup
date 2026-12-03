import { Component, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/http-error';
import { destacarErros } from '../../../shared/destacar-erros';
import { PasswordField } from '../../../shared/password-field/password-field';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, PasswordField],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: [this.params.get('email') ?? '', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
    manterConectado: [true],
  });

  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);

  /** Mensagem vinda de outra tela (conta criada, senha alterada, sessão expirada). */
  protected readonly aviso = this.params.has('verificado')
    ? 'E-mail verificado e conta criada! Faça login para continuar.'
    : this.params.has('senhaAlterada')
      ? 'Senha alterada com sucesso. Entre com a nova senha.'
      : this.params.has('expirada')
        ? 'Sua sessão expirou. Entre novamente.'
        : null;

  constructor() {
    // o erro de login some assim que a pessoa volta a digitar no e-mail ou na senha
    this.form.controls.email.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.erro.set(null));
    this.form.controls.senha.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.erro.set(null));
  }

  protected invalido(campo: 'email' | 'senha'): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, senha, manterConectado } = this.form.getRawValue();
    // o erro anterior fica na tela até a resposta, para a caixa não mudar de tamanho
    this.enviando.set(true);

    this.auth.login({ email: email.trim(), senha }, manterConectado).subscribe({
      next: () => {
        const voltar = this.params.get('voltar');
        this.router.navigateByUrl(voltar?.startsWith('/') ? voltar : '/app');
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e, 'E-mail ou senha inválidos.'));
        destacarErros(this.el.nativeElement);
      },
    });
  }
}
