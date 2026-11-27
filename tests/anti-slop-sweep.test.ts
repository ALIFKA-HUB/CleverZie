import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(full);
    if (/\.(ts|tsx|css)$/.test(entry.name)) return [full];
    return [];
  });
}

describe('Anti-Slop Floor Rules (Hallmark + Design-Taste)', () => {
  const srcFiles = collectSourceFiles(path.resolve(process.cwd(), 'src'));

  it('contains zero banned lucide-react imports, transition-all utilities, or h-screen classes', () => {
    const violations: string[] = [];
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('lucide-react')) {
        violations.push(`${file}: banned lucide-react import`);
      }
      if (/\btransition-all\b/.test(content)) {
        violations.push(`${file}: banned transition-all`);
      }
      if (/\bh-screen\b/.test(content)) {
        violations.push(`${file}: banned h-screen (use 100dvh)`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('contains zero em-dashes or en-dashes in public UI components and pages', () => {
    const publicDirs = [
      path.resolve(process.cwd(), 'src/app/(public)'),
      path.resolve(process.cwd(), 'src/components'),
    ];
    const violations: string[] = [];
    for (const dir of publicDirs) {
      for (const file of collectSourceFiles(dir)) {
        const content = fs.readFileSync(file, 'utf8');
        if (/[—–]/.test(content)) {
          violations.push(`${file}: contains banned em/en-dash character`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
