import assert from 'node:assert/strict';
import test from 'node:test';
import { formatCitation } from '../../src/app/manual-source/utils/citation-format';

test('formats book citation by template values', () => {
  const result = formatCitation(
    '{authors} {title}. - {edition} {city}: {publisher}, {year}. - {pages} с.',
    [
      { name: 'authors', type: 'text' },
      { name: 'title', type: 'text' },
      { name: 'edition', type: 'text' },
      { name: 'city', type: 'text' },
      { name: 'publisher', type: 'text' },
      { name: 'year', type: 'number' },
      { name: 'pages', type: 'number' }
    ],
    {
      authors: 'Иванов И. И.',
      title: 'Основы программирования',
      edition: '2-е изд.',
      city: 'Самара',
      publisher: 'Наука',
      year: 2026,
      pages: 714
    }
  );

  assert.equal(result, 'Иванов И. И. Основы программирования. - 2-е изд. Самара: Наука, 2026. - 714 с.');
});

test('removes unknown placeholders and normalizes spaces', () => {
  const result = formatCitation(
    '{authors} {title} // {journal}. - {year}. - № {issue}. - С. {pages}.',
    [
      { name: 'authors', type: 'text' },
      { name: 'title', type: 'text' },
      { name: 'journal', type: 'text' },
      { name: 'year', type: 'number' }
    ],
    {
      authors: 'Петров П. П.',
      title: 'Тестирование веб-приложений',
      journal: 'Информационные технологии',
      year: 2026
    }
  );

  assert.equal(result, 'Петров П. П. Тестирование веб-приложений // Информационные технологии. - 2026. - №. - С.');
});

test('formats date fields through custom date formatter', () => {
  const result = formatCitation(
    '{title} [Электронный ресурс]. - URL: {url} (дата обращения: {accessDate}).',
    [
      { name: 'title', type: 'text' },
      { name: 'url', type: 'url' },
      { name: 'accessDate', type: 'date' }
    ],
    {
      title: 'Документация проекта',
      url: 'https://example.com',
      accessDate: '2026-06-30'
    },
    () => '30.06.2026'
  );

  assert.equal(result, 'Документация проекта [Электронный ресурс]. - URL: https://example.com (дата обращения: 30.06.2026).');
});
