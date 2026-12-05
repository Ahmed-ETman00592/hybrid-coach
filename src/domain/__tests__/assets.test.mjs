import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../data/exercises';

describe('Offline Exercise Photos on Disk', () => {
  it('ensures every exercise image path resolves to a non-empty jpg in public/exercises', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const ex of EXERCISES) {
      for (const rel of ex.images) {
        const cleanRel = rel.replace(/^\.\//, '');
        const absPath = path.join(publicDir, cleanRel);
        expect(fs.existsSync(absPath), `Missing image: ${absPath}`).toBe(true);
        const stat = fs.statSync(absPath);
        expect(stat.size, `Too small image: ${absPath}`).toBeGreaterThan(2000);
      }
    }
  });
});
