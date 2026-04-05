import { Component } from '@angular/core';
import { AppShellComponent, NavItem } from '../../shared/components/app-shell/app-shell.component';

@Component({
  selector: 'app-user-layout',
  imports: [AppShellComponent],
  template: `
    <app-shell
      [navItems]="navItems"
      brandLabel="VaultBank"
      userRoleKey="user.layout.roleUser"
    />
  `,
})
export class UserLayoutComponent {
  readonly navItems: NavItem[] = [
    { link: '/dashboard',  icon: 'pi-home',                  labelKey: 'user.layout.navDashboard'  },
    { link: '/accounts',   icon: 'pi-credit-card',           labelKey: 'user.layout.navAccounts'   },
    { link: '/top-up',     icon: 'pi-arrow-circle-up',       labelKey: 'user.layout.navTopUp'      },
    { link: '/transfers',  icon: 'pi-arrow-right-arrow-left', labelKey: 'user.layout.navTransfers' },
    { link: '/settings',   icon: 'pi-cog',                   labelKey: 'user.layout.navSettings'   },
  ];
}
