import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const sourceDir = path.resolve(scriptDir, '../src');
const targets = [
  'pages/public',
  'pages/orders',
  'pages/profile',
  'pages/support',
  'components/public',
  'components/auth',
  'components/ProtectedRoute.jsx',
  'context/AuthContext.jsx',
  'services/api.js',
  'pages/auth/Login.jsx',
  'pages/auth/Signup.jsx',
  'pages/auth/ForgotPassword.jsx',
  'pages/auth/VerifyOtp.jsx',
  'pages/auth/ResetPassword.jsx',
  'pages/auth/CustomerChangePassword.jsx',
];

const fixedPathPatterns = [
  /\bto\s*=\s*["'](\/[^"']*)["']/g,
  /\bnavigate\(\s*["'](\/[^"']*)["']/g,
  /\bwindow\.location\.href\s*=\s*["'](\/[^"']*)["']/g,
  /\bhref\s*=\s*["'](\/[^"']*)["']/g,
];

const collectFiles = async (target) => {
  const targetPath = path.join(sourceDir, target);
  const targetStat = await stat(targetPath);
  if (targetStat.isFile()) return [targetPath];

  const entries = await readdir(targetPath, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const entryPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) return collectFiles(path.relative(sourceDir, entryPath));
    return /\.(jsx|js)$/.test(entry.name) ? [entryPath] : [];
  }));
  return files.flat();
};

const files = (await Promise.all(targets.map(collectFiles))).flat();
const failures = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  for (const pattern of fixedPathPatterns) {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      const route = match[1];
      if (route.startsWith('/admin')) continue;
      failures.push({
        file: path.relative(sourceDir, file).replaceAll('\\', '/'),
        line: source.slice(0, match.index).split(/\r?\n/).length,
        route,
      });
    }
  }
}

if (failures.length > 0) {
  console.error('Customer navigation audit found fixed English-only routes:');
  for (const failure of failures) {
    console.error(`- ${failure.file}:${failure.line} ${failure.route}`);
  }
  process.exitCode = 1;
} else {
  console.log(`Customer navigation audit passed across ${files.length} files.`);
}
