import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LangSwitcherComponent } from '../../core/components/lang-switcher/lang-switcher.component';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, TranslateModule, LangSwitcherComponent],
  templateUrl: './landing.component.html',
})
export class LandingComponent {
  readonly currentYear = new Date().getFullYear();

  readonly features = [
    { icon: 'pi-shield', titleKey: 'landing.features.security.title', descKey: 'landing.features.security.desc' },
    { icon: 'pi-chart-line', titleKey: 'landing.features.investments.title', descKey: 'landing.features.investments.desc' },
    { icon: 'pi-bolt', titleKey: 'landing.features.transfers.title', descKey: 'landing.features.transfers.desc' },
    { icon: 'pi-globe', titleKey: 'landing.features.multi.title', descKey: 'landing.features.multi.desc' },
    { icon: 'pi-wallet', titleKey: 'landing.features.accounts.title', descKey: 'landing.features.accounts.desc' },
    { icon: 'pi-headphones', titleKey: 'landing.features.support.title', descKey: 'landing.features.support.desc' },
  ];

  readonly stats = [
    { value: '10K+', labelKey: 'landing.stats.clients' },
    { value: '$2.4B', labelKey: 'landing.stats.assets' },
    { value: '99.9%', labelKey: 'landing.stats.uptime' },
    { value: '24/7', labelKey: 'landing.stats.support' },
  ];
}
