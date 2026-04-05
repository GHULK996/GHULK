import { Component } from '@angular/core';
import { AppShellComponent, NavItem } from '../../shared/components/app-shell/app-shell.component';

@Component({
  selector: 'app-admin',
  imports: [AppShellComponent],
  template: `
    <app-shell
      [navItems]="navItems"
      brandLabel="Admin Panel"
      userRoleKey="admin.layout.roleSuperAdmin"
    />
  `,
})
export class AdminComponent {
  readonly navItems: NavItem[] = [
    { link: '/admin/pending',        icon: 'pi-clock',       labelKey: 'admin.layout.navPending'       },
    { link: '/admin/users',          icon: 'pi-users',       labelKey: 'admin.layout.navAllUsers'      },
    { link: '/admin/add-user',       icon: 'pi-user-plus',   labelKey: 'admin.layout.navAddUser'       },
    { link: '/admin/chat',           icon: 'pi-comments',    labelKey: 'admin.layout.navChat'          },
  ];
}
