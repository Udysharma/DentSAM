import { describe, expect, it } from 'vitest';
import { CLASS_DATA, getRec } from './constants';
import { generateTreatmentPlanFromDetections } from './treatmentPlanHelper';

describe('CLASS_DATA & getRec', () => {
  it('contains all 6 YOLO dental classes', () => {
    expect(Object.keys(CLASS_DATA)).toEqual([
      'BDC-BDR',
      'Caries',
      'Fractured Teeth',
      'Healthy Teeth',
      'Impacted teeth',
      'Infection',
    ]);
  });

  it('selects recommendation tier accurately from confidence threshold', () => {
    const caries = CLASS_DATA['Caries'];
    expect(getRec(caries, 0.85)).toBe(caries.rec.high);
    expect(getRec(caries, 0.75)).toBe(caries.rec.high);
    expect(getRec(caries, 0.6)).toBe(caries.rec.medium);
    expect(getRec(caries, 0.5)).toBe(caries.rec.medium);
    expect(getRec(caries, 0.49)).toBe(caries.rec.low);
  });
});

describe('generateTreatmentPlanFromDetections', () => {
  it('excludes Healthy Teeth and maps pathology classes regardless of casing', () => {
    const plan = generateTreatmentPlanFromDetections([
      { label: 'Healthy Teeth', conf: 0.98 },
      { label: 'Impacted teeth', conf: 0.82 },
      { label: 'Impacted Teeth', conf: 0.77 },
      { label: 'Infection', conf: 0.91 },
    ]);

    expect(plan).toHaveLength(3);
    expect(plan[0].procedureName).toContain('Surgical Wisdom Tooth Extraction');
    expect(plan[0].condition).toBe('Impacted teeth #1');
    expect(plan[1].procedureName).toContain('Surgical Wisdom Tooth Extraction');
    expect(plan[2].procedureName).toContain('Root Canal Therapy');
    expect(plan[2].estCostMin).toBe(4500);
  });

  it('resolves numeric YOLO class indices matching CLASS_DATA ordering', () => {
    // 0: BDC-BDR, 1: Caries, 2: Fractured Teeth, 3: Healthy Teeth, 4: Impacted teeth, 5: Infection
    const plan = generateTreatmentPlanFromDetections([
      { label: 0, conf: 0.88 },
      { label: 3, conf: 0.95 }, // Healthy Teeth -> skipped
      { label: 5, conf: 0.84 },
    ]);

    expect(plan).toHaveLength(2);
    expect(plan[0].condition).toBe('BDC-BDR #1');
    expect(plan[1].condition).toBe('Infection #1');
  });
});
