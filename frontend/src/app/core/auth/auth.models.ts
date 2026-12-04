export type TipoLoja = 'VAREJO' | 'ATACADO';

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  lojaId?: number;
  nomeLoja?: string;
  tipoLoja?: TipoLoja;
  token?: string;
}

export interface LojaConfigurada {
  lojaId: number;
  tipoLoja: TipoLoja;
  nomeLoja: string | null;
}

export interface CadastroRequest {
  nome: string;
  email: string;
  senha: string;
  nomeLoja: string;
  tipoLoja: TipoLoja;
}

export interface CodigoRequest {
  email: string;
  codigo: string;
}

export interface NovaSenhaRequest extends CodigoRequest {
  novaSenha: string;
  confirmarSenha: string;
}
