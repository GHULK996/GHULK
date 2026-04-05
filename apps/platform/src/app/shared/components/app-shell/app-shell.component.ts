import { Component, OnDestroy, inject, signal, input } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { LangSwitcherComponent } from '../../../core/components/lang-switcher/lang-switcher.component';
import { ChatWidgetComponent } from '../chat-widget/chat-widget.component';

export interface NavItem {
  link: string;
  icon: string;   // e.g. 'pi-clock'
  labelKey: string; // i18n key
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastModule, ConfirmDialogModule, TranslateModule, LangSwitcherComponent, ChatWidgetComponent],
  templateUrl: './app-shell.component.html',
})
export class AppShellComponent implements OnDestroy {
  readonly navItems    = input.required<NavItem[]>();
  readonly brandLabel  = input.required<string>();
  readonly userRoleKey = input<string>('');

  private readonly authService = inject(AuthService);
  private readonly router      = inject(Router);
  private readonly navSub: Subscription;

  collapsed    = signal(true);
  mobileOpen   = signal(false);
  userMenuOpen = signal(false);

  constructor() {
    this.navSub = this.router.events.pipe(
      filter(e => e instanceof NavigationEnd)
    ).subscribe(() => this.mobileOpen.set(false));
  }

  ngOnDestroy(): void {
    this.navSub.unsubscribe();
  }

  toggleSidebar(): void {
    if (window.innerWidth < 768) {
      this.mobileOpen.update(v => !v);
    } else {
      this.collapsed.update(v => !v);
    }
  }

  logout(): void {
    this.authService.logout();
  }

  get userName(): string {
    const u = this.authService.currentUser();
    return u ? `${u.firstName} ${u.lastName}` : '';
  }

  get userInitials(): string {
    const u = this.authService.currentUser();
    return u ? `${u.firstName[0]}${u.lastName[0]}` : '';
  }

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }
}
