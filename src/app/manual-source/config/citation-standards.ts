import gost705 from './GOST_7_0_5_2008.json';
import gost100 from './GOST_R_7_0_100_2018.json';
import gost711 from './GOST_7_0_11_2011.json';
import university from './UNIVERSITY_STYLE.json';

export interface CitationStandard {
  id: string;
  label: string;
  description: string;
  config: Record<string, any>;
}

export const CITATION_STANDARDS: CitationStandard[] = [
  {
    id: 'GOST_7_0_5_2008',
    label: 'ГОСТ 7.0.5-2008',
    description: 'Библиографическая ссылка',
    config: (gost705 as any)['GOST_7_0_5_2008']
  },
  {
    id: 'GOST_R_7_0_100_2018',
    label: 'ГОСТ Р 7.0.100-2018',
    description: 'Библиографическая запись и описание',
    config: (gost100 as any)['GOST_R_7_0_100_2018']
  },
  {
    id: 'GOST_7_0_11_2011',
    label: 'ГОСТ 7.0.11-2011',
    description: 'Диссертации и авторефераты',
    config: (gost711 as any)['GOST_7_0_11_2011']
  },
  {
    id: 'UNIVERSITY_STYLE',
    label: 'Университетский стиль',
    description: 'Пресет на основе ГОСТ для учебных работ',
    config: (university as any)['UNIVERSITY_STYLE']
  }
];

export const CITATION_CONFIGS = CITATION_STANDARDS.reduce<Record<string, Record<string, any>>>((acc, standard) => {
  acc[standard.id] = standard.config;
  return acc;
}, {});
