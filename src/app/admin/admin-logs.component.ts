import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService, SystemLog } from '../services/admin.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-admin-logs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-logs.component.html',
  styleUrl: './admin-logs.component.scss'
})
export class AdminLogsComponent implements OnInit {
  logs: SystemLog[] = [];
  loading = false;
  error = '';

  constructor(
    private admin: AdminService,
    public auth: AuthService
  ) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    if (!this.auth.currentUser) {
      this.error = 'Для просмотра системного журнала необходимо войти в аккаунт.';
      return;
    }

    this.loading = true;
    this.error = '';

    this.admin.getLogs().subscribe({
      next: (logs) => {
        this.logs = logs;
        this.loading = false;
      },
      error: (error) => {
        this.error = error.error?.message || 'Не удалось загрузить системный журнал.';
        this.loading = false;
      }
    });
  }

  getLevelLabel(level: string): string {
    const labels: Record<string, string> = {
      info: 'Информация',
      warn: 'Предупреждение',
      error: 'Ошибка'
    };

    return labels[level] || level;
  }

  getLevelClass(level: string): string {
    const classes: Record<string, string> = {
      info: 'text-bg-primary',
      warn: 'text-bg-warning',
      error: 'text-bg-danger'
    };

    return classes[level] || 'text-bg-secondary';
  }

  formatDetails(details: Record<string, unknown>): string {
    return Object.keys(details || {}).length ? JSON.stringify(details, null, 2) : '-';
  }
}
