import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Skip auth headers for external API calls (e.g. CoinGecko)
  const isExternal = req.url.startsWith('http') && !req.url.includes('localhost:3000');
  if (isExternal) return next(req);

  const authService = inject(AuthService);
  const token = authService.getToken();
  const lang = (typeof localStorage !== 'undefined' && localStorage.getItem('lang')) || 'en';

  const headers: Record<string, string> = { 'Accept-Language': lang };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const cloned = req.clone({ setHeaders: headers });
  return next(cloned).pipe(
    tap({
      error: (err) => {
        if (err.status === 401 && authService.isLoggedIn()) {
          authService.logout();
        }
      },
    }),
  );
};
