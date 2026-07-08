import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface SystemLog {
  id: number;
  user_id: number | null;
  email: string | null;
  name: string | null;
  level: 'info' | 'warn' | 'error';
  action: string;
  message: string;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly apiUrl = 'http://localhost:3000/api/admin';

  constructor(private http: HttpClient, private auth: AuthService) {}

  getLogs(): Observable<SystemLog[]> {
    return this.http.get<SystemLog[]>(`${this.apiUrl}/logs`, {
      headers: this.authHeaders()
    });
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
