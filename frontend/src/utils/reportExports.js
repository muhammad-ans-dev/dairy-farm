const APP_NAME = 'Abdullah Dairy Farm';

const safeFilename = (value = 'report') => String(value)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '') || 'report';

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const normalizeCell = (value) => {
  if (value === null || value === undefined) return '';
  const normalized = String(value).replace(/\r?\n|\r/g, ' ');
  return /^[=+\-@]/.test(normalized.trimStart()) ? `'${normalized}` : normalized;
};

export const exportRowsToCSV = ({ filename, columns, rows }) => {
  const csvRows = [
    columns.map((column) => `"${normalizeCell(column.header).replace(/"/g, '""')}"`).join(','),
    ...rows.map((row) => columns.map((column) => {
      const value = typeof column.value === 'function' ? column.value(row) : row[column.key];
      return `"${normalizeCell(value).replace(/"/g, '""')}"`;
    }).join(',')),
  ];

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFilename(filename)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

export const printReport = ({ title, subtitle, summary = [], sections = [] }) => {
  const reportWindow = window.open('', '_blank', 'width=1100,height=800');
  if (!reportWindow) return false;

  const generatedAt = new Date().toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const summaryHtml = summary.length
    ? `<div class="summary">${summary.map((item) => `
        <div class="summary-card">
          <span>${escapeHtml(item.label)}</span>
          <strong>${escapeHtml(item.value)}</strong>
        </div>
      `).join('')}</div>`
    : '';

  const sectionsHtml = sections.map((section) => {
    const headers = section.columns.map((column) => `<th>${escapeHtml(column.header)}</th>`).join('');
    const rows = section.rows.length
      ? section.rows.map((row) => `
          <tr>
            ${section.columns.map((column) => {
              const value = typeof column.value === 'function' ? column.value(row) : row[column.key];
              return `<td>${escapeHtml(value)}</td>`;
            }).join('')}
          </tr>
        `).join('')
      : `<tr><td colspan="${section.columns.length}">No records found</td></tr>`;

    return `
      <section>
        <h2>${escapeHtml(section.title)}</h2>
        ${section.subtitle ? `<p class="section-subtitle">${escapeHtml(section.subtitle)}</p>` : ''}
        <table>
          <thead><tr>${headers}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </section>
    `;
  }).join('');

  reportWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          * { box-sizing: border-box; }
          body { color: #1f2937; font-family: Arial, sans-serif; margin: 32px; }
          header { border-bottom: 2px solid #10b981; margin-bottom: 20px; padding-bottom: 16px; }
          .brand { color: #059669; font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
          h1 { color: #111827; font-size: 26px; margin: 6px 0 4px; }
          h2 { color: #111827; font-size: 16px; margin: 24px 0 6px; }
          p { margin: 0; }
          .muted, .section-subtitle { color: #6b7280; font-size: 12px; }
          .summary { display: grid; gap: 10px; grid-template-columns: repeat(4, 1fr); margin: 20px 0; }
          .summary-card { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px; }
          .summary-card span { color: #6b7280; display: block; font-size: 11px; margin-bottom: 6px; text-transform: uppercase; }
          .summary-card strong { color: #111827; display: block; font-size: 16px; }
          table { border-collapse: collapse; margin-top: 10px; width: 100%; }
          th, td { border: 1px solid #e5e7eb; font-size: 12px; padding: 8px; text-align: left; vertical-align: top; }
          th { background: #f3f4f6; color: #374151; font-weight: 700; }
          tr:nth-child(even) td { background: #f9fafb; }
          @media print {
            body { margin: 18mm; }
            .summary { grid-template-columns: repeat(2, 1fr); }
            section { break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <header>
          <p class="brand">${APP_NAME}</p>
          <h1>${escapeHtml(title)}</h1>
          ${subtitle ? `<p class="muted">${escapeHtml(subtitle)}</p>` : ''}
          <p class="muted">Generated on ${escapeHtml(generatedAt)}</p>
        </header>
        ${summaryHtml}
        ${sectionsHtml}
      </body>
    </html>
  `);
  reportWindow.document.close();
  reportWindow.focus();
  reportWindow.print();
  return true;
};
