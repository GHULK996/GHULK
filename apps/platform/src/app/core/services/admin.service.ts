import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User, WithPasskey } from '../models/user.model';

const API = 'http://localhost:3000/api/admin';

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  username?: string;
  password?: string;
  newPasskey?: string;
  role?: 'USER' | 'ADMIN';
  status?: 'PENDING' | 'ACTIVE' | 'REJECTED';
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private readonly http: HttpClient) {}

  getAllUsers(filters?: { search?: string; status?: string }): Observable<User[]> {
    const params: Record<string, string> = {};
    if (filters?.search) params['search'] = filters.search;
    if (filters?.status) params['status'] = filters.status;
    return this.http.get<User[]>(`${API}/users`, { params });
  }

  getPendingUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${API}/users/pending`);
  }

  createUser(payload: CreateUserPayload): Observable<WithPasskey> {
    return this.http.post<WithPasskey>(`${API}/users`, payload);
  }

  approveUser(id: string): Observable<WithPasskey> {
    return this.http.patch<WithPasskey>(`${API}/users/${id}/approve`, {});
  }

  rejectUser(id: string): Observable<User> {
    return this.http.patch<User>(`${API}/users/${id}/reject`, {});
  }

  updateUser(id: string, payload: UpdateUserPayload): Observable<User> {
    return this.http.patch<User>(`${API}/users/${id}`, payload);
  }

  deleteUser(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${API}/users/${id}`);
  }

  regeneratePasskey(id: string): Observable<WithPasskey> {
    return this.http.patch<WithPasskey>(`${API}/users/${id}/regenerate-passkey`, {});
  }
}
