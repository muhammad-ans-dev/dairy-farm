import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  translateAdminStatus,
  translateAdminText,
} from '../src/i18n/admin/adminTranslations.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const sourceDir = path.resolve(scriptDir, '../src');

const scanTargets = [
  'apps/admin',
  'components/layout/AdminLayout.jsx',
  'components/layout/AdminNavbar.jsx',
  'components/layout/AdminSidebar.jsx',
  'components/i18n/AdminLanguageSwitcher.jsx',
  'components/dashboard',
  'components/ui',
  'pages/admin',
  'pages/animals',
  'pages/attendance',
  'pages/auth/AdminLogin.jsx',
  'pages/auth/ChangePassword.jsx',
  'pages/branches',
  'pages/dashboards',
  'pages/deliveries',
  'pages/employees',
  'pages/expenses',
  'pages/inventory',
  'pages/orders/OrderDetail.jsx',
  'pages/orders/OrderHistory.jsx',
  'pages/orders/Reviews.jsx',
  'pages/payments',
  'pages/products',
  'pages/reports',
  'pages/salary',
  'pages/sales',
  'pages/users',
  'pages/vendors',
];

const requiredTranslations = [
  'Admin Panel',
  'Dashboard',
  'Animals',
  'Inventory',
  'Orders',
  'Products',
  'Users',
  'Reports',
  'Website Content',
  'Good Morning',
  'Change Password',
  'Logout',
  'Login as',
  'Secure Login',
  'Add Product',
  'Edit Animal',
  'Delete Attendance Record?',
  'Search by employee...',
  'Select Employee',
  'Email is required',
  'Payment Review',
  'Branch Performance',
  'No records found',
  'No report rows available to export',
  'Failed to load employees',
  'Showing 1–8 of 20',
];

const ignoredText = new Set([
  'A',
  'AI',
  'API',
  'CSV',
  'ETA',
  'ID',
  'JPG',
  'JSON',
  'N/A',
  'PDF',
  'PKR',
  'PNG',
  'Rs',
  'SMS',
  'URL',
  'WEBP',
  'XLSX',
  'Abdullah Dairy Farm',
  'Abdullah Dairy Farm • Admin Panel v2.0 • Secured',
  'EN',
  'English',
]);

const normalize = (value) => String(value ?? '')
  .replace(/&apos;/g, "'")
  .replace(/&amp;/g, '&')
  .replace(/â€“/g, '–')
  .replace(/â€¢/g, '•')
  .replace(/\s+/g, ' ')
  .trim();

const shouldAudit = (value) => {
  const text = normalize(value);
  if (!text || ignoredText.has(text)) return false;
  if (/[;{}]/.test(text)) return false;
  if (/\b(?:return|const|let|case|default|function)\b/.test(text)) return false;
  if (!/[A-Za-z]{2}/.test(text)) return false;
  if (/^(https?:|tel:|mailto:|data:|\/assets\/|\/admin\/)/i.test(text)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(text)) return false;
  if (/^(?:PKR|Rs)\s?[\d,]+$/i.test(text)) return false;
  if (/^[A-Z0-9 /&().:+#-]{1,10}$/.test(text)) return false;
  if (/^[a-z][a-z0-9_-]*$/.test(text) && text.length < 4) return false;
  if (/^\d+(?:\.\d+)?\s?(?:L|kg|days?|months?|years?)$/i.test(text)) return false;
  if (/^[\d\s.,:/–-]+$/.test(text)) return false;
  return true;
};

const collectFiles = async (target) => {
  const targetPath = path.join(sourceDir, target);
  const targetStat = await stat(targetPath);
  if (targetStat.isFile()) return [targetPath];

  const entries = await readdir(targetPath, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const entryPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      return collectFiles(path.relative(sourceDir, entryPath));
    }
    return entry.name.endsWith('.jsx') ? [entryPath] : [];
  }));
  return nested.flat();
};

const addCandidate = (candidates, text, index, sourceType) => {
  const normalized = normalize(text);
  if (normalized) candidates.push({ text: normalized, index, sourceType });
};

const files = [...new Set((await Promise.all(scanTargets.map(collectFiles))).flat())].sort();
const missing = [];

for (const phrase of requiredTranslations) {
  assert.notEqual(
    translateAdminText(phrase, 'ur'),
    phrase,
    `Missing admin Urdu translation for "${phrase}"`
  );
  assert.equal(
    translateAdminText(phrase, 'en'),
    phrase,
    `English admin text should stay unchanged for "${phrase}"`
  );
}

for (const status of ['Pending', 'Active', 'Inactive', 'Present', 'Leave', 'Overdue', 'Delivered']) {
  assert.notEqual(
    translateAdminStatus(status, 'ur'),
    status,
    `Missing admin Urdu status for "${status}"`
  );
}

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const lines = source.split(/\r?\n/);
  const candidates = [];

  for (const match of source.matchAll(/<[A-Za-z][^>]*>([^<>{};]+)</g)) {
    addCandidate(candidates, match[1], match.index, 'jsx-text');
  }

  for (const match of source.matchAll(/\b(?:placeholder|title|aria-label|alt)=["']([^"']+)["']/g)) {
    addCandidate(candidates, match[1], match.index, 'jsx-attribute');
  }

  for (const match of source.matchAll(/\b(?:label|header|title|subtitle|eyebrow|helper|emptyTitle|emptyMessage|message|confirmText|cancelText|searchPlaceholder|reportTitle|reportSubtitle)\s*[:=]\s*["'`]([^"'`${}]+)["'`]/g)) {
    addCandidate(candidates, match[1], match.index, 'prop-or-object-text');
  }

  for (const match of source.matchAll(/\btoast\.(?:success|error|info|warning|warn)\(\s*["'`]([^"'`${}]+)["'`]/g)) {
    addCandidate(candidates, match[1], match.index, 'toast-text');
  }

  for (const candidate of candidates) {
    if (!shouldAudit(candidate.text)) continue;

    const line = source.slice(0, candidate.index).split(/\r?\n/).length;
    const sourceLine = lines[line - 1] || '';
    if (
      sourceLine.includes('t(') ||
      sourceLine.includes('translateAdminText(') ||
      sourceLine.includes('data-admin-i18n-ignore') ||
      sourceLine.includes('data-i18n-ignore') ||
      sourceLine.includes('aria-pressed') ||
      sourceLine.includes('path:') ||
      sourceLine.includes('to:') ||
      sourceLine.includes('href=')
    ) continue;

    if (translateAdminText(candidate.text, 'ur') !== candidate.text) continue;

    missing.push({
      file: path.relative(sourceDir, file).replaceAll('\\', '/'),
      line,
      text: candidate.text,
      sourceType: candidate.sourceType,
    });
  }
}

const uniqueMissing = [...new Map(
  missing.map((entry) => [`${entry.file}:${entry.line}:${entry.text}`, entry])
).values()];

const bootstrap = await readFile(path.join(sourceDir, 'apps/admin/bootstrap.jsx'), 'utf8');
assert.match(bootstrap, /AdminLanguageProvider/, 'Admin bootstrap must wrap app with AdminLanguageProvider');

const adminRoot = await readFile(path.join(sourceDir, 'apps/admin/AdminRoot.jsx'), 'utf8');
assert.match(adminRoot, /AdminTranslationBoundary/, 'Admin root must wrap app with AdminTranslationBoundary');

const navbar = await readFile(path.join(sourceDir, 'components/layout/AdminNavbar.jsx'), 'utf8');
assert.match(navbar, /AdminLanguageSwitcher/, 'Admin navbar must include the admin language switcher');

const adminLogin = await readFile(path.join(sourceDir, 'pages/auth/AdminLogin.jsx'), 'utf8');
assert.match(adminLogin, /AdminLanguageSwitcher/, 'Admin login must include the admin language switcher');

if (uniqueMissing.length > 0) {
  console.error('Admin Urdu translation audit found untranslated visible text:');
  for (const entry of uniqueMissing) {
    console.error(`- ${entry.file}:${entry.line} [${entry.sourceType}] "${entry.text}"`);
  }
  process.exitCode = 1;
} else {
  console.log(`Admin Urdu translation audit passed across ${files.length} files.`);
}
