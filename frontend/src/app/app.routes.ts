import { Routes } from '@angular/router';
import { authGuard, lojaGuard, visitanteGuard } from './core/auth/auth.guards';
import { AuthHero } from './features/auth/auth-layout/auth-layout';

/**
 * Telas de autenticação compartilham o mesmo layout (rota pai).
 * Cada tela é carregada sob demanda (loadComponent) para o primeiro acesso ser leve.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: '',
    loadComponent: () => import('./features/auth/auth-layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      {
        path: 'login',
        title: 'Entrar · StockUp',
        canActivate: [visitanteGuard],
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'cadastro',
        title: 'Criar conta · StockUp',
        canActivate: [visitanteGuard],
        loadComponent: () => import('./features/auth/cadastro/cadastro').then((m) => m.Cadastro),
      },
      {
        path: 'verificar-email',
        title: 'Verificar e-mail · StockUp',
        loadComponent: () => import('./features/auth/verificar-email/verificar-email').then((m) => m.VerificarEmail),
      },
      {
        path: 'recuperar-senha',
        title: 'Recuperar senha · StockUp',
        data: {
          hero: {
            titulo: 'Vamos recuperar seu acesso.',
            subtitulo: 'Insira seus dados para redefinir sua senha com segurança.',
          } satisfies AuthHero,
        },
        loadComponent: () => import('./features/auth/recuperar-senha/recuperar-senha').then((m) => m.RecuperarSenha),
      },
    ],
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'loja',
        title: 'Configurar loja · StockUp',
        data: { titulo: 'Configurar loja', subtitulo: 'Informe os dados da sua loja', acaoNovaVenda: false },
        loadComponent: () => import('./features/configurar-loja/configurar-loja').then((m) => m.ConfigurarLoja),
      },
      {
        path: '',
        title: 'Dashboard · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Dashboard', subtitulo: 'Resumo de vendas e dívidas' },
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'produtos',
        title: 'Produtos · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Produtos', subtitulo: 'Produtos e estoque da loja' },
        loadComponent: () => import('./features/produtos/produtos').then((m) => m.Produtos),
      },
      {
        path: 'produtos/novo',
        title: 'Cadastrar produto · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Cadastrar produto', subtitulo: 'Dados, preços e quantidades', acaoNovaVenda: false },
        loadComponent: () => import('./features/produtos/produto-novo/produto-novo').then((m) => m.ProdutoNovo),
      },
      {
        path: 'clientes',
        title: 'Clientes · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Clientes', subtitulo: 'Clientes da sua loja' },
        loadComponent: () => import('./features/clientes/clientes').then((m) => m.Clientes),
      },
      {
        path: 'dividas',
        title: 'Dívidas · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Dívidas', subtitulo: 'Parcelas a receber dos clientes' },
        loadComponent: () => import('./features/dividas/dividas').then((m) => m.Dividas),
      },
      {
        path: 'perfil',
        title: 'Meu perfil · StockUp',
        data: { titulo: 'Meu perfil', subtitulo: 'Seus dados e os da loja', acaoNovaVenda: false },
        loadComponent: () => import('./features/perfil/perfil').then((m) => m.Perfil),
      },
      {
        path: 'configuracoes',
        title: 'Configurações · StockUp',
        data: { titulo: 'Configurações', subtitulo: 'Preferências da conta e da loja', acaoNovaVenda: false },
        loadComponent: () => import('./features/configuracoes/configuracoes').then((m) => m.Configuracoes),
      },
      {
        path: 'vendas',
        title: 'Vendas · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Vendas', subtitulo: 'Histórico de vendas da loja' },
        loadComponent: () => import('./features/vendas/vendas-lista/vendas-lista').then((m) => m.VendasLista),
      },
      {
        path: 'vendas/nova',
        title: 'Nova venda · StockUp',
        canActivate: [lojaGuard],
        data: { titulo: 'Nova venda', subtitulo: 'Itens e forma de pagamento', acaoNovaVenda: false },
        loadComponent: () => import('./features/vendas/venda-nova/venda-nova').then((m) => m.VendaNova),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
