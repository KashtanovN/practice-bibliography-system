const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const API_URL = process.env.API_URL || 'http://localhost:3000/api';

const results = [];

async function runTest(name, fn) {
  const startedAt = Date.now();

  try {
    await fn();
    results.push({
      name,
      status: 'passed',
      durationMs: Date.now() - startedAt,
      message: 'Тест выполнен успешно'
    });
  } catch (error) {
    results.push({
      name,
      status: 'failed',
      durationMs: Date.now() - startedAt,
      message: error.message
    });
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text}`);
  }

  return body;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function authHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

function renderReport() {
  const passed = results.filter((result) => result.status === 'passed').length;
  const failed = results.filter((result) => result.status === 'failed').length;
  const generatedAt = new Date().toLocaleString('ru-RU');

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>Отчет по API-тестам</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 32px; color: #1f2937; }
    h1 { margin-bottom: 8px; }
    .summary { display: flex; gap: 12px; margin: 20px 0; }
    .card { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #d1d5db; padding: 10px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; }
    .passed { color: #047857; font-weight: 700; }
    .failed { color: #b91c1c; font-weight: 700; }
  </style>
</head>
<body>
  <h1>Отчет по API-тестам</h1>
  <p>Дата формирования: ${generatedAt}</p>
  <p>Адрес API: ${API_URL}</p>
  <div class="summary">
    <div class="card">Всего тестов: ${results.length}</div>
    <div class="card">Успешно: ${passed}</div>
    <div class="card">Ошибки: ${failed}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Тест</th>
        <th>Статус</th>
        <th>Время, мс</th>
        <th>Результат</th>
      </tr>
    </thead>
    <tbody>
      ${results
        .map(
          (result) => `<tr>
        <td>${escapeHtml(result.name)}</td>
        <td class="${result.status}">${result.status === 'passed' ? 'Успешно' : 'Ошибка'}</td>
        <td>${result.durationMs}</td>
        <td>${escapeHtml(result.message)}</td>
      </tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function main() {
  let token = '';

  await runTest('Проверка работоспособности API', async () => {
    const body = await request('/health');
    assert(body.status === 'ok', 'API вернул некорректный статус');
  });

  await runTest('Авторизация администратора', async () => {
    const body = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@admin.com', password: 'admin' })
    });

    assert(body.token, 'Токен не получен');
    assert(body.user.email === 'admin@admin.com', 'Вошел не администратор');
    token = body.token;
  });

  await runTest('Создание библиографической записи', async () => {
    const body = await request('/references', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        sourceType: 'book',
        standard: 'GOST_7_0_5_2008',
        title: 'Тестовая книга',
        authors: 'Иванов И. И.',
        publicationYear: 2026,
        formattedText: 'Иванов И. И. Тестовая книга. - Самара: Наука, 2026. - 100 с.',
        fields: { title: 'Тестовая книга', authors: 'Иванов И. И.', year: 2026 }
      })
    });

    assert(body.id, 'Идентификатор записи не получен');
  });

  await runTest('Получение списка библиографических записей', async () => {
    const body = await request('/references', {
      headers: authHeaders(token)
    });

    assert(Array.isArray(body), 'Ответ не является массивом');
    assert(body.length > 0, 'Список записей пуст');
  });

  await runTest('Получение системного журнала администратором', async () => {
    const body = await request('/admin/logs', {
      headers: authHeaders(token)
    });

    assert(Array.isArray(body), 'Ответ системного журнала не является массивом');
    assert(body.length > 0, 'Системный журнал пуст');
  });

  mkdirSync('reports', { recursive: true });
  writeFileSync(join('reports', 'test-report.html'), renderReport(), 'utf8');
  writeFileSync(join('reports', 'api-test-results.json'), JSON.stringify(results, null, 2), 'utf8');

  const failed = results.some((result) => result.status === 'failed');
  console.log(`API tests: ${results.length}, passed: ${results.filter((result) => result.status === 'passed').length}, failed: ${results.filter((result) => result.status === 'failed').length}`);
  console.log('HTML report: reports/test-report.html');

  if (failed) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
