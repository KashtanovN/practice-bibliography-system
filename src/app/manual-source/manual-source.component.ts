import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DynamicSourceFormComponent } from './components/dynamic-source-form/dynamic-source-form.component';
import { CITATION_STANDARDS } from './config/citation-standards';

@Component({
  selector: 'app-manual-source',
  standalone: true,
  imports: [CommonModule, DynamicSourceFormComponent],
  templateUrl: './manual-source.component.html',
  styleUrls: ['./manual-source.component.scss']
})
export class ManualSourceComponent {
  standards = CITATION_STANDARDS;

  sources = [
    { value: 'book', label: 'Книга' },
    { value: 'journal-article', label: 'Статья из журнала' },
    { value: 'collection-article', label: 'Статья из сборника' },
    { value: 'thesis', label: 'Диссертация' },
    { value: 'abstract', label: 'Автореферат диссертации' },
    { value: 'patent', label: 'Патент' },
    { value: 'regulation', label: 'Нормативный документ' },
    { value: 'internet-resource', label: 'Интернет-ресурс' }
  ];

  selectedStandardId = 'GOST_7_0_5_2008';
  selectedSourceType = '';
  selectedSourceLabel = '';

  selectStandard(standardId: string): void {
    this.selectedStandardId = standardId;
  }

  selectSourceType(sourceType: string): void {
    this.selectedSourceType = sourceType;
    const selected = this.sources.find((source) => source.value === sourceType);
    this.selectedSourceLabel = selected?.label || '';
  }
}
