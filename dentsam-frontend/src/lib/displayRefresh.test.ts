import { describe, expect, it } from 'vitest';
import { frameLerp, snapRefreshRate } from './displayRefresh';

describe('displayRefresh', () => {
  it('snaps measured frame intervals to standard monitor refresh rates', () => {
    expect(snapRefreshRate(59.94)).toBe(60);
    expect(snapRefreshRate(119.8)).toBe(120);
    expect(snapRefreshRate(143.9)).toBe(144);
    expect(snapRefreshRate(165.2)).toBe(165);
    expect(snapRefreshRate(239.7)).toBe(240);
    expect(snapRefreshRate(-5)).toBe(60);
  });

  it('produces equivalent smoothing across 60Hz and 120Hz/240Hz frame intervals', () => {
    const k60 = frameLerp(0.055, 1 / 60);
    expect(k60).toBeCloseTo(0.055, 4);

    // Two 120Hz steps should match one 60Hz step
    const k120 = frameLerp(0.055, 1 / 120);
    const remainingAfterTwo120 = Math.pow(1 - k120, 2);
    expect(1 - remainingAfterTwo120).toBeCloseTo(k60, 5);
  });
});
