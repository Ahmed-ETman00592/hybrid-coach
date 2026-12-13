import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../data/exercises';
import {
  DAY_CARDIO_FINISHER,
  DAY_RAMP_WARMUP,
  DAY_STRETCHES,
  DESK_POSTURE_RESET,
} from '../../data/mobility';

describe('Offline Exercise & Stretch Media on Disk', () => {
  it('ensures every exercise gif and thumb resolves to non-empty files in public/exercises', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const ex of EXERCISES) {
      const gifAbs = path.join(publicDir, ex.gif.replace(/^\.\//, ''));
      const thumbAbs = path.join(publicDir, ex.thumb.replace(/^\.\//, ''));
      expect(fs.existsSync(gifAbs), `Missing gif: ${gifAbs}`).toBe(true);
      expect(fs.statSync(gifAbs).size, `Too small gif: ${gifAbs}`).toBeGreaterThan(10000);
      expect(fs.existsSync(thumbAbs), `Missing thumb: ${thumbAbs}`).toBe(true);
      expect(fs.statSync(thumbAbs).size, `Too small thumb: ${thumbAbs}`).toBeGreaterThan(2000);
    }
  });

  it('ensures every stretch gif and thumb resolves to non-empty files in public/stretches', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const allStretches = [
      ...DAY_STRETCHES.upper_a,
      ...DAY_STRETCHES.lower_a,
      ...DAY_STRETCHES.upper_b,
      ...DAY_STRETCHES.lower_b,
    ];
    for (const st of allStretches) {
      const gifAbs = path.join(publicDir, st.gif.replace(/^\.\//, ''));
      const thumbAbs = path.join(publicDir, st.thumb.replace(/^\.\//, ''));
      expect(fs.existsSync(gifAbs), `Missing stretch gif: ${gifAbs}`).toBe(true);
      expect(fs.statSync(gifAbs).size, `Too small stretch gif: ${gifAbs}`).toBeGreaterThan(10000);
      expect(fs.existsSync(thumbAbs), `Missing stretch thumb: ${thumbAbs}`).toBe(true);
      expect(fs.statSync(thumbAbs).size, `Too small stretch thumb: ${thumbAbs}`).toBeGreaterThan(2000);
    }
  });

  it('ensures every RAMP warmup and cardio finisher gif/thumb resolves to non-empty files in public/warmups', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const day of ['upper_a', 'lower_a', 'upper_b', 'lower_b']) {
      const warmup = DAY_RAMP_WARMUP[day];
      const cardio = DAY_CARDIO_FINISHER[day];
      const mediaPairs = [
        [warmup.raiseGif, warmup.raiseThumb],
        [cardio.gif, cardio.thumb],
        ...warmup.drills.map((d) => [d.gif, d.thumb]),
      ];
      for (const [gifRel, thumbRel] of mediaPairs) {
        const gifAbs = path.join(publicDir, gifRel.replace(/^\.\//, ''));
        const thumbAbs = path.join(publicDir, thumbRel.replace(/^\.\//, ''));
        expect(fs.existsSync(gifAbs), `Missing warmup gif: ${gifAbs}`).toBe(true);
        expect(fs.statSync(gifAbs).size, `Too small warmup gif: ${gifAbs}`).toBeGreaterThan(10000);
        expect(fs.existsSync(thumbAbs), `Missing warmup thumb: ${thumbAbs}`).toBe(true);
        expect(fs.statSync(thumbAbs).size, `Too small warmup thumb: ${thumbAbs}`).toBeGreaterThan(2000);
      }
    }

    for (const drill of DESK_POSTURE_RESET) {
      const gifAbs = path.join(publicDir, drill.gif.replace(/^\.\//, ''));
      const thumbAbs = path.join(publicDir, drill.thumb.replace(/^\.\//, ''));
      expect(fs.existsSync(gifAbs), `Missing posture gif: ${gifAbs}`).toBe(true);
      expect(fs.statSync(gifAbs).size, `Too small posture gif: ${gifAbs}`).toBeGreaterThan(10000);
      expect(fs.existsSync(thumbAbs), `Missing posture thumb: ${thumbAbs}`).toBe(true);
      expect(fs.statSync(thumbAbs).size, `Too small posture thumb: ${thumbAbs}`).toBeGreaterThan(2000);
    }
  });
});
