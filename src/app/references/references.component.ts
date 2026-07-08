import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BibliographicReference, ReferenceService } from '../services/reference.service';

@Component({
  selector: 'app-references',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './references.component.html'
})
export class ReferencesComponent implements OnInit {
  references: BibliographicReference[] = [];
  q = '';
  type = '';
  error = '';
  loading = false;

  constructor(private referencesApi: ReferenceService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';

    this.referencesApi.list({ q: this.q, type: this.type }).subscribe({
      next: (items) => {
        this.references = items;
        this.loading = false;
      },
      error: (error) => {
        this.error = error.status === 401 ? 'Войдите, чтобы посмотреть сохранённые ссылки' : 'Не удалось загрузить ссылки';
        this.loading = false;
      }
    });
  }

  deleteReference(id: number): void {
    this.referencesApi.delete(id).subscribe({
      next: () => this.load(),
      error: () => (this.error = 'Не удалось удалить ссылку')
    });
  }
}
