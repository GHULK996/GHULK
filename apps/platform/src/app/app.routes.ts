import { Route } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { guestGuard } from './core/guards/guest.guard';

export const appRoutes: Route[] = [
  // ── Default redirect ──────────────────────────────────────────────────────
  { path: '', redirectTo: 'landing', pathMatch: 'full' },

  // ── Landing (public) ────────────────────────────────────────────────────
  {
    path: 'landing',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },

  // ── Auth (public, redirects if already logged in) ───────────────────────
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
      },
    ],
  },

  // ── Admin panel (admin role required) ─── declared before user layout ─────
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/admin.component').then((m) => m.AdminComponent),
    children: [
      { path: '', redirectTo: 'users', pathMatch: 'full' },
      {
        path: 'pending',
        loadComponent: () =>
          import('./features/admin/pages/pending/pending.component').then((m) => m.PendingComponent),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/pages/user-list/user-list.component').then((m) => m.UserListComponent),
      },
      {
        path: 'users/:id',
        loadComponent: () =>
          import('./features/admin/pages/user-detail/user-detail.component').then((m) => m.UserDetailComponent),
      },
      {
        path: 'add-user',
        loadComponent: () =>
          import('./features/admin/pages/add-user/add-user.component').then((m) => m.AddUserComponent),
      },
      {
        path: 'chat',
        loadComponent: () =>
          import('./features/admin/pages/chat/admin-chat.component').then((m) => m.AdminChatComponent),
      },
    ],
  },

  // ── User layout (sidebar shell) — wraps dashboard + accounts + top-up ──────
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/user-layout/user-layout.component').then((m) => m.UserLayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'accounts',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/accounts/account-list/account-list.component').then((m) => m.AccountListComponent),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/accounts/account-detail/account-detail.component').then((m) => m.AccountDetailComponent),
          },
        ],
      },
      {
        path: 'top-up',
        loadComponent: () =>
          import('./features/top-up/top-up.component').then((m) => m.TopUpComponent),
      },
      {
        path: 'transfers',
        loadComponent: () =>
          import('./features/transfers/transfers.component').then((m) => m.TransfersComponent),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
    ],
  },

  // ── Wildcard ──────────────────────────────────────────────────────────────
  { path: '**', redirectTo: 'landing' },
];
