import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Account,
  AccountInterestInfo,
  AccountSummary,
  CreateAccountPayload,
  CreateInterestRulePayload,
  CreateInvestmentPayload,
  CreateTopUpRequestPayload,
  CreateTransactionPayload,
  CreateTransferRequestPayload,
  InterestRule,
  Investment,
  PaginatedResponse,
  TopUpRequest,
  Transaction,
  TransferRequest,
  UpdateAccountPayload,
  UpdateInterestRulePayload,
} from '../models/account.model';
import { User } from '../models/user.model';

const USER_API  = 'http://localhost:3000/api/accounts';
const ADMIN_API = 'http://localhost:3000/api/admin';

@Injectable({ providedIn: 'root' })
export class AccountsService {
  constructor(private readonly http: HttpClient) {}

  // ─── User endpoints ───────────────────────────────────────────────────────────

  getAccounts(): Observable<Account[]> {
    return this.http.get<Account[]>(USER_API);
  }

  getSummary(): Observable<AccountSummary> {
    return this.http.get<AccountSummary>(`${USER_API}/summary`);
  }

  getAccount(id: string): Observable<Account> {
    return this.http.get<Account>(`${USER_API}/${id}`);
  }

  createAccount(payload: CreateAccountPayload): Observable<Account> {
    return this.http.post<Account>(USER_API, payload);
  }

  updateAccount(id: string, payload: UpdateAccountPayload): Observable<Account> {
    return this.http.patch<Account>(`${USER_API}/${id}`, payload);
  }

  deleteAccount(id: string): Observable<void> {
    return this.http.delete<void>(`${USER_API}/${id}`);
  }

  setPriority(id: string): Observable<Account> {
    return this.http.patch<Account>(`${USER_API}/${id}/priority`, {});
  }

  toggleActive(id: string): Observable<Account> {
    return this.http.patch<Account>(`${USER_API}/${id}/toggle`, {});
  }

  getRecentTransactions(limit = 10): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${USER_API}/recent-transactions`, {
      params: { limit: limit.toString() },
    });
  }

  getTransactions(accountId: string, page = 1, limit = 20): Observable<PaginatedResponse<Transaction>> {
    return this.http.get<PaginatedResponse<Transaction>>(`${USER_API}/${accountId}/transactions`, {
      params: { page: page.toString(), limit: limit.toString() },
    });
  }

  addTransaction(accountId: string, payload: CreateTransactionPayload): Observable<Transaction> {
    return this.http.post<Transaction>(`${USER_API}/${accountId}/transactions`, payload);
  }

  createTopUpRequest(accountId: string, payload: CreateTopUpRequestPayload): Observable<TopUpRequest> {
    return this.http.post<TopUpRequest>(`${USER_API}/${accountId}/topup-requests`, payload);
  }

  getMyTopUpRequests(): Observable<TopUpRequest[]> {
    return this.http.get<TopUpRequest[]>(`${USER_API}/my-topup-requests`);
  }

  // ─── Transfer Request endpoints (user) ────────────────────────────────────────

  createTransferRequest(accountId: string, payload: CreateTransferRequestPayload): Observable<TransferRequest> {
    return this.http.post<TransferRequest>(`${USER_API}/${accountId}/transfer-requests`, payload);
  }

  getMyTransferRequests(): Observable<TransferRequest[]> {
    return this.http.get<TransferRequest[]>(`${USER_API}/my-transfer-requests`);
  }

  // ─── Admin endpoints ──────────────────────────────────────────────────────────

  adminGetUser(userId: string): Observable<User> {
    return this.http.get<User>(`${ADMIN_API}/users/${userId}`);
  }

  adminGetAccounts(userId: string): Observable<Account[]> {
    return this.http.get<Account[]>(`${ADMIN_API}/users/${userId}/accounts`);
  }

  adminGetSummary(userId: string): Observable<AccountSummary> {
    return this.http.get<AccountSummary>(`${ADMIN_API}/users/${userId}/accounts/summary`);
  }

  adminCreateAccount(userId: string, payload: CreateAccountPayload): Observable<Account> {
    return this.http.post<Account>(`${ADMIN_API}/users/${userId}/accounts`, payload);
  }

  adminUpdateAccount(id: string, payload: UpdateAccountPayload): Observable<Account> {
    return this.http.patch<Account>(`${ADMIN_API}/accounts/${id}`, payload);
  }

  adminDeleteAccount(id: string): Observable<void> {
    return this.http.delete<void>(`${ADMIN_API}/accounts/${id}`);
  }

  adminSetPriority(id: string): Observable<Account> {
    return this.http.patch<Account>(`${ADMIN_API}/accounts/${id}/priority`, {});
  }

  adminToggleActive(id: string): Observable<Account> {
    return this.http.patch<Account>(`${ADMIN_API}/accounts/${id}/toggle`, {});
  }

  adminGetTransactions(accountId: string, page = 1, limit = 20): Observable<PaginatedResponse<Transaction>> {
    return this.http.get<PaginatedResponse<Transaction>>(`${ADMIN_API}/accounts/${accountId}/transactions`, {
      params: { page: page.toString(), limit: limit.toString() },
    });
  }

  adminAddTransaction(accountId: string, payload: CreateTransactionPayload): Observable<Transaction> {
    return this.http.post<Transaction>(`${ADMIN_API}/accounts/${accountId}/transactions`, payload);
  }

  adminGetTopUpRequestsByUser(userId: string): Observable<TopUpRequest[]> {
    return this.http.get<TopUpRequest[]>(`${ADMIN_API}/users/${userId}/topup-requests`);
  }

  adminGetTopUpRequests(status?: 'PENDING' | 'APPROVED' | 'REJECTED'): Observable<TopUpRequest[]> {
    const params: Record<string, string> = {};
    if (status) params['status'] = status;
    return this.http.get<TopUpRequest[]>(`${ADMIN_API}/topup-requests`, { params });
  }

  adminApproveTopUp(id: string): Observable<TopUpRequest> {
    return this.http.patch<TopUpRequest>(`${ADMIN_API}/topup-requests/${id}/approve`, {});
  }

  adminRejectTopUp(id: string): Observable<TopUpRequest> {
    return this.http.patch<TopUpRequest>(`${ADMIN_API}/topup-requests/${id}/reject`, {});
  }

  // ─── Transfer Request endpoints (admin) ──────────────────────────────────────

  adminGetTransferRequestsByUser(userId: string): Observable<TransferRequest[]> {
    return this.http.get<TransferRequest[]>(`${ADMIN_API}/users/${userId}/transfer-requests`);
  }

  adminGetTransferRequests(status?: 'PENDING' | 'APPROVED' | 'REJECTED'): Observable<TransferRequest[]> {
    const params: Record<string, string> = {};
    if (status) params['status'] = status;
    return this.http.get<TransferRequest[]>(`${ADMIN_API}/transfer-requests`, { params });
  }

  adminApproveTransfer(id: string): Observable<TransferRequest> {
    return this.http.patch<TransferRequest>(`${ADMIN_API}/transfer-requests/${id}/approve`, {});
  }

  adminRejectTransfer(id: string, reason?: string): Observable<TransferRequest> {
    return this.http.patch<TransferRequest>(`${ADMIN_API}/transfer-requests/${id}/reject`, { reason });
  }

  // ─── Investment endpoints (user) ────────────────────────────────────────────

  getMyInvestments(): Observable<Investment[]> {
    return this.http.get<Investment[]>(`${USER_API}/my-investments`);
  }

  acceptInvestment(investmentId: string, accountId: string): Observable<Investment> {
    return this.http.patch<Investment>(`${USER_API}/investments/${investmentId}/accept`, { accountId });
  }

  declineInvestment(investmentId: string): Observable<Investment> {
    return this.http.patch<Investment>(`${USER_API}/investments/${investmentId}/decline`, {});
  }

  // ─── Investment endpoints (admin) ───────────────────────────────────────────

  adminGetInvestmentsByUser(userId: string): Observable<Investment[]> {
    return this.http.get<Investment[]>(`${ADMIN_API}/users/${userId}/investments`);
  }

  adminCreateInvestment(userId: string, payload: CreateInvestmentPayload): Observable<Investment> {
    return this.http.post<Investment>(`${ADMIN_API}/users/${userId}/investments`, payload);
  }

  adminCancelInvestment(id: string): Observable<Investment> {
    return this.http.patch<Investment>(`${ADMIN_API}/investments/${id}/cancel`, {});
  }

  adminCompleteInvestment(id: string): Observable<Investment> {
    return this.http.patch<Investment>(`${ADMIN_API}/investments/${id}/complete`, {});
  }

  adminDeleteInvestment(id: string): Observable<void> {
    return this.http.delete<void>(`${ADMIN_API}/investments/${id}`);
  }

  // ─── Interest info (user) ──────────────────────────────────────────────────

  getMyInterestInfo(): Observable<AccountInterestInfo[]> {
    return this.http.get<AccountInterestInfo[]>(`${USER_API}/my-interest-info`);
  }

  // ─── Interest rules (admin, per-user) ───────────────────────────────────────

  adminGetInterestRulesByUser(userId: string): Observable<InterestRule[]> {
    return this.http.get<InterestRule[]>(`${ADMIN_API}/users/${userId}/interest-rules`);
  }

  adminCreateInterestRule(userId: string, payload: CreateInterestRulePayload): Observable<InterestRule> {
    return this.http.post<InterestRule>(`${ADMIN_API}/users/${userId}/interest-rules`, payload);
  }

  adminUpdateInterestRule(id: string, payload: UpdateInterestRulePayload): Observable<InterestRule> {
    return this.http.patch<InterestRule>(`${ADMIN_API}/interest-rules/${id}`, payload);
  }

  adminDeleteInterestRule(id: string): Observable<void> {
    return this.http.delete<void>(`${ADMIN_API}/interest-rules/${id}`);
  }
}
