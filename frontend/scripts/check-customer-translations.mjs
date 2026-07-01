import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { translateText } from '../src/i18n/urduTranslations.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const sourceDir = path.resolve(scriptDir, '../src');
const scanTargets = [
  'pages/public',
  'pages/orders',
  'pages/profile',
  'pages/support',
  'components/public',
  'components/auth',
  'components/layout/PublicLayout.jsx',
  'pages/auth/Login.jsx',
  'pages/auth/Signup.jsx',
  'pages/auth/ForgotPassword.jsx',
  'pages/auth/VerifyOtp.jsx',
  'pages/auth/ResetPassword.jsx',
  'pages/auth/CustomerChangePassword.jsx',
];

const ignoredText = new Set([
  'Abdullah Dairy Farm',
  'Rao Farid Ullah Khan',
  'Logo',
  'PKR',
  'Rs',
  'OTP',
  'ETA',
  'PDF',
  'JPG',
  'PNG',
  'WEBP',
  'IBAN',
  'N/A',
  '000000',
]);

const normalize = (value) => value
  .replace(/&apos;/g, "'")
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();

const shouldAudit = (value) => {
  if (!value || ignoredText.has(value)) return false;
  if (!/[A-Za-z]{2}/.test(value)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(value)) return false;
  if (/^(https?:|tel:|mailto:|data:)/i.test(value)) return false;
  if (/^(?:PKR|Rs)\s?[\d,]+$/i.test(value)) return false;
  if (/^[A-Z0-9 /&().:+#-]{1,12}$/.test(value)) return false;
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

const files = (await Promise.all(scanTargets.map(collectFiles))).flat();
const missing = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const candidates = [];

  for (const match of source.matchAll(/<[A-Za-z][^>]*>([^<>{}]+)</g)) {
    candidates.push({ text: normalize(match[1]), index: match.index });
  }

  for (const match of source.matchAll(/\b(?:placeholder|title|aria-label)=["']([^"']+)["']/g)) {
    candidates.push({ text: normalize(match[1]), index: match.index });
  }

  const lines = source.split(/\r?\n/);
  for (const candidate of candidates) {
    if (!shouldAudit(candidate.text)) continue;
    if (translateText(candidate.text, 'ur') !== candidate.text) continue;

    const line = source.slice(0, candidate.index).split(/\r?\n/).length;
    const sourceLine = lines[line - 1] || '';
    if (sourceLine.includes('t(') || sourceLine.includes('translateText(')) continue;

    missing.push({
      file: path.relative(sourceDir, file).replaceAll('\\', '/'),
      line,
      text: candidate.text,
    });
  }
}

const uniqueMissing = [...new Map(
  missing.map((entry) => [`${entry.file}:${entry.line}:${entry.text}`, entry])
).values()];

if (uniqueMissing.length > 0) {
  console.error('Customer Urdu translation audit found untranslated visible text:');
  for (const entry of uniqueMissing) {
    console.error(`- ${entry.file}:${entry.line} "${entry.text}"`);
  }
  process.exitCode = 1;
} else {
  console.log(`Customer Urdu translation audit passed across ${files.length} files.`);
}
