import { Component, inject, signal } from '@angular/core';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-lang-switcher',
  standalone: true,
  template: `
    <div class="relative">
      <button
        (click)="toggleOpen()"
        class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border-0 bg-transparent cursor-pointer"
        style="color: var(--color-text)"
      >
        <span class="text-lg leading-none">{{ currentFlag }}</span>
      </button>

      @if (open()) {
      <div class="fixed inset-0 z-10" (click)="open.set(false)"></div>
      <div
        class="absolute right-0 mt-1 w-36 rounded-lg shadow-lg border overflow-hidden z-20"
        style="top: 100%; background: var(--color-surface); border-color: var(--color-border);"
      >
        @for (lang of langs; track lang.code) {
        <button
          (click)="select(lang.code)"
          class="w-full px-3 py-2.5 text-left text-sm flex items-center gap-2.5 cursor-pointer border-0 transition-colors"
          [style.background]="
            lang.code === activeLang
              ? 'var(--color-brand-light)'
              : 'transparent'
          "
          [style.color]="
            lang.code === activeLang
              ? 'var(--color-brand)'
              : 'var(--color-text)'
          "
        >
          <span class="text-base leading-none">{{ lang.flag }}</span>
          <span class="font-medium">{{ lang.label }}</span>
        </button>
        }
      </div>
      }
    </div>
  `,
})
export class LangSwitcherComponent {
  private readonly langService = inject(LanguageService);

  open = signal(false);

  readonly langs = [
    { code: 'en', flag: '🇺🇸', label: 'English' },
    { code: 'es', flag: '🇪🇸', label: 'Español' },
  ];

  get activeLang(): string {
    return this.langService.getActiveLang();
  }

  get currentFlag(): string {
    return this.langs.find((l) => l.code === this.activeLang)?.flag ?? '🇺🇸';
  }

  select(lang: string): void {
    this.langService.setLang(lang);
    this.open.set(false);
  }

  toggleOpen(): void {
    this.open.update((v) => !v);
  }
}
