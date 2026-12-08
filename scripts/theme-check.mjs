import { check, Severity } from '@shopify/theme-check-node';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const offenses = await check(root);
const names = {
  [Severity.ERROR]: 'error',
  [Severity.WARNING]: 'warning',
  [Severity.INFO]: 'info',
};

const sorted = [...offenses].sort((a, b) => {
  const file = String(a.uri || '').localeCompare(String(b.uri || ''));
  if (file !== 0) return file;
  return (a.start?.line || 0) - (b.start?.line || 0);
});

for (const offense of sorted) {
  const file = String(offense.uri || '').replace(/^file:\/\//, '');
  const line = offense.start?.line != null ? offense.start.line + 1 : 0;
  console.log(`${names[offense.severity] || offense.severity}\t${offense.check}\t${file}:${line}\t${offense.message}`);
}

const errors = offenses.filter((offense) => offense.severity === Severity.ERROR);
console.log(`\n${offenses.length} offenses, ${errors.length} errors`);
process.exit(errors.length ? 1 : 0);
