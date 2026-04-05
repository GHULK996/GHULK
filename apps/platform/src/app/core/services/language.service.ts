import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly LANG_KEY = 'lang';

  readonly availableLangs = ['en', 'es'];

  setLang(lang: string): void {
    localStorage.setItem(this.LANG_KEY, lang);
    this.translate.use(lang);
  }

  getActiveLang(): string {
    return this.translate.currentLang || this.translate.defaultLang || 'en';
  }
}
