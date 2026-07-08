import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

interface AuthResponse {
  user: AuthUser;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api/auth';
  private readonly tokenKey = 'practice_bibliography_system_token';
  private readonly userKey = 'practice_bibliography_system_user';
  private readonly userSubject = new BehaviorSubject<AuthUser | null>(this.readUser());

  readonly user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {}

  get token(): string | null {
    return this.isBrowser() ? localStorage.getItem(this.tokenKey) : null;
  }

  get currentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  get isAdmin(): boolean {
    return this.currentUser?.email === 'admin@admin.com';
  }

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, { name, email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, { email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  logout(): void {
    if (this.isBrowser()) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
    }

    this.userSubject.next(null);
  }

  private saveSession(response: AuthResponse): void {
    if (this.isBrowser()) {
      localStorage.setItem(this.tokenKey, response.token);
      localStorage.setItem(this.userKey, JSON.stringify(response.user));
    }

    this.userSubject.next(response.user);
  }

  private readUser(): AuthUser | null {
    if (!this.isBrowser()) {
      return null;
    }

    const raw = localStorage.getItem(this.userKey);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  }

  private isBrowser(): boolean {
    return typeof localStorage !== 'undefined';
  }
}
