import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PlatformSettings, UpdateSettingsPayload } from '../models/settings.model';

const API = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  constructor(private readonly http: HttpClient) {}

  getSettings(): Observable<PlatformSettings> {
    return this.http.get<PlatformSettings>(`${API}/settings`);
  }

  updateSettings(payload: UpdateSettingsPayload): Observable<PlatformSettings> {
    return this.http.patch<PlatformSettings>(`${API}/admin/settings`, payload);
  }
}
