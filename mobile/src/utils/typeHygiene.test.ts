import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * M2 guard: `no-explicit-any` is an ESLint rule, not a tsc flag, and this
 * repo has no ESLint setup — so this test enforces the same invariant in
 * `vitest` (which runs in CI). Source files must not contain explicit `any`
 * annotations; use `unknown` + narrowing or documented schema overlays in
 * `src/api/client.ts` instead.
 *
 * Excluded: generated OpenAPI schema, tests themselves, and the two
 * comments in `client.ts` that document the overlay policy.
 */
const ROOTS = ['src', 'app'];
const EXCLUDE_DIRS = ['node_modules'];
const EXCLUDE_FILES = ['schema.ts'];
const FORBIDDEN = /:\s*any\b|as\s+any\b|<\s*any\b|any\s*\[\]|Array<\s*any\s*>|Record<\s*string\s*,\s*any\s*>/;

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (!EXCLUDE_DIRS.includes(entry)) out.push(...collectFiles(full));
      continue;
    }
    if ((extname(full) === '.ts' || extname(full) === '.tsx') && !full.endsWith('.test.ts')) {
      if (!EXCLUDE_FILES.includes(entry)) out.push(full);
    }
  }
  return out;
}

describe('Type hygiene (M2: no explicit any)', () => {
  it('contains no explicit `any` in app source', () => {
    const offenders: string[] = [];
    for (const root of ROOTS) {
      for (const file of collectFiles(root)) {
        const content = readFileSync(file, 'utf8')
          // Strip block comments, then line comments, so doc mentions of
          // `any` (e.g. the overlay policy in `client.ts`) don't trip the scan.
          .replace(/\/\*[\s\S]*?\*\//g, '');
        const lines = content.split('\n');
        lines.forEach((line, index) => {
          const stripped = line.split('//')[0];
          if (FORBIDDEN.test(stripped)) {
            offenders.push(`${file}:${index + 1}: ${line.trim()}`);
          }
        });
      }
    }
    expect(offenders, `Explicit \`any\` found:\n${offenders.join('\n')}`).toEqual([]);
  });
});
