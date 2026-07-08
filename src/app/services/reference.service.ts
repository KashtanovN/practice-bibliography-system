import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface BibliographicReference {
  id: number;
  source_type: string;
  standard: string;
  title: string;
  authors: string | null;
  publication_year: number | null;
  formatted_text: string;
  fields: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateReferencePayload {
  sourceType: string;
  standard: string;
  title: string;
  authors?: string | null;
  publicationYear?: number | null;
  formattedText: string;
  fields: Record<string, unknown>;
}

@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private readonly apiUrl = 'http://localhost:3000/api/references';

  constructor(private http: HttpClient, private auth: AuthService) {}

  list(filters: { q?: string; type?: string } = {}): Observable<BibliographicReference[]> {
    let params = new HttpParams();

    if (filters.q) {
      params = params.set('q', filters.q);
    }

    if (filters.type) {
      params = params.set('type', filters.type);
    }

    return this.http.get<BibliographicReference[]>(this.apiUrl, {
      params,
      headers: this.authHeaders()
    });
  }

  create(payload: CreateReferencePayload): Observable<BibliographicReference> {
    return this.http.post<BibliographicReference>(this.apiUrl, payload, {
      headers: this.authHeaders()
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, {
      headers: this.authHeaders()
    });
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
