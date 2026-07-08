import { Routes } from '@angular/router';
import { ManualSourceComponent } from './manual-source/manual-source.component';
import { DynamicSourceFormComponent } from './manual-source/components/dynamic-source-form/dynamic-source-form.component';
import { ImportSourceComponent } from './import-source/import-source.component';
import { LoginComponent } from './auth/login.component';
import { RegisterComponent } from './auth/register.component';
import { ReferencesComponent } from './references/references.component';
import { AdminLogsComponent } from './admin/admin-logs.component';

export const routes: Routes = [
  { path: '', redirectTo: 'manual-source', pathMatch: 'full' },
  { path: 'manual-source', component: ManualSourceComponent },
  { path: 'manual-source/:type', component: DynamicSourceFormComponent },
  { path: 'import-source', component: ImportSourceComponent },
  { path: 'references', component: ReferencesComponent },
  { path: 'admin/logs', component: AdminLogsComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent }
];
