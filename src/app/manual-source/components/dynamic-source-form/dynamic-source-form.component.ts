import { Component, Input, OnChanges } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { CITATION_CONFIGS } from '../../config/citation-standards';
import { AuthService } from '../../../services/auth.service';
import { ReferenceService } from '../../../services/reference.service';
import { formatCitation } from '../../utils/citation-format';

@Component({
  selector: 'app-dynamic-source-form',
  templateUrl: './dynamic-source-form.component.html',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule]
})
export class DynamicSourceFormComponent implements OnChanges {
  @Input() sourceType!: string;
  @Input() standard = 'GOST_7_0_5_2008';

  form!: FormGroup;
  fields: any[] = [];
  currentFormat = '';
  saveMessage = '';
  saveError = '';
  saving = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private referencesApi: ReferenceService
  ) {}

  getSourceLabel(): string {
    const standardConfig = CITATION_CONFIGS[this.standard];
    return standardConfig?.[this.sourceType]?.label || this.sourceType;
  }

  ngOnChanges(): void {
    const standardConfig = CITATION_CONFIGS[this.standard];
    const typeConfig = standardConfig?.[this.sourceType];

    if (!typeConfig) {
      this.currentFormat = '';
      this.fields = [];
      return;
    }

    this.currentFormat = typeConfig.format || '';
    this.fields = typeConfig.fields || [];
    this.saveMessage = '';
    this.saveError = '';

    const group: Record<string, unknown> = {};
    this.fields.forEach((field) => {
      group[field.name] = [null, field.required ? [Validators.required] : []];
    });

    this.form = this.fb.group(group);
  }

  getFormattedCitation(): string {
    if (!this.form.valid) {
      return 'Заполните все обязательные поля';
    }

    return formatCitation(this.currentFormat, this.fields, this.form.getRawValue(), (value) => this.formatDate(value));
  }

  saveCitation(): void {
    if (!this.auth.currentUser) {
      this.saveError = 'Чтобы сохранить ссылку, сначала войдите в аккаунт.';
      this.saveMessage = '';
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError = 'Заполните обязательные поля перед сохранением.';
      this.saveMessage = '';
      return;
    }

    const fields = this.form.getRawValue();
    const formattedText = this.getFormattedCitation();

    this.saving = true;
    this.saveError = '';
    this.saveMessage = '';

    this.referencesApi
      .create({
        sourceType: this.sourceType,
        standard: this.standard,
        title: fields['title'] || fields['journal'] || fields['collection'] || this.getSourceLabel(),
        authors: fields['authors'] || fields['author'] || null,
        publicationYear: fields['year'] ? Number(fields['year']) : null,
        formattedText,
        fields
      })
      .subscribe({
        next: () => {
          this.saveMessage = 'Ссылка сохранена.';
          this.saving = false;
        },
        error: (error) => {
          this.saveError = error.error?.message || 'Не удалось сохранить ссылку.';
          this.saving = false;
        }
      });
  }

  private formatDate(date: string): string {
    return new Date(date).toLocaleDateString('ru-RU');
  }
}
