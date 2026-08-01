/**
 * constants.ts
 *
 * Shared configuration constants used across multiple components.
 * Single source of truth for CLASS_DATA (dental condition metadata).
 */

export interface ClassEntry {
  color: string;
  sev: string;
  /** Recommendation text keyed by confidence tier */
  rec: {
    /** High confidence  ≥ 75%  — definitive finding, act promptly */
    high: string;
    /** Medium confidence 50–74% — likely finding, verify & treat */
    medium: string;
    /** Low confidence   < 50%  — possible finding, monitor & confirm */
    low: string;
  };
}

/**
 * Returns the appropriate recommendation string based on confidence (0–1).
 *  ≥ 0.75  → high tier
 *  0.50–0.74 → medium tier
 *  < 0.50  → low tier
 */
export function getRec(entry: ClassEntry, conf: number): string {
  if (conf >= 0.75) return entry.rec.high;
  if (conf >= 0.50) return entry.rec.medium;
  return entry.rec.low;
}

/**
 * Dental condition class data — matches the AI model's 6 output classes.
 * color : hex colour used for bounding boxes, masks, badges.
 * sev   : severity label shown to the doctor.
 * rec   : clinical recommendation text (tiered by confidence).
 */
export const CLASS_DATA: Record<string, ClassEntry> = {
  'BDC-BDR': {
    color: '#be123c',
    sev: 'Extreme',
    rec: {
      high:   'Confirmed Badly Decayed Crown/Root. Non-restorable; immediate Extraction indicated. Refer for prosthodontic replacement.',
      medium: 'Likely Badly Decayed Crown/Root. Clinical probing & periapical X-ray recommended to confirm restorability before extraction.',
      low:    'Possible early crown/root decay detected. Monitor with follow-up X-ray in 3–6 months; clinical examination advised.',
    },
  },
  Caries: {
    color: '#0ea5e9',
    sev: 'Moderate',
    rec: {
      high:   'Active caries confirmed. Immediate restorative treatment (composite/amalgam filling) based on cavity depth.',
      medium: 'Likely carious lesion. Clinical probing recommended to determine depth; restorative filling probable.',
      low:    'Possible early carious lesion. Preventive measures (fluoride, dietary advice) and 6-month review advised.',
    },
  },
  'Fractured Teeth': {
    color: '#f97316',
    sev: 'High',
    rec: {
      high:   'Confirmed fracture. Assess pulp vitality immediately. Crown, Splint, or Extraction indicated depending on fracture level.',
      medium: 'Likely fracture detected. Clinical percussion & sensitivity tests recommended; treatment depends on fracture extent.',
      low:    'Possible crack or fracture line. Transillumination test advised; monitor and review if symptomatic.',
    },
  },
  'Healthy Teeth': {
    color: '#22c55e',
    sev: 'None',
    rec: {
      high:   'Normal healthy anatomy confirmed. Continue routine oral hygiene and 6-month recall.',
      medium: 'Likely healthy. No significant pathology detected; maintain routine hygiene and scheduled recalls.',
      low:    'Appears normal but low confidence. Clinical examination recommended to rule out early-stage pathology.',
    },
  },
  'Impacted teeth': {
    color: '#eab308',
    sev: 'Moderate',
    rec: {
      high:   'Confirmed impaction. Evaluate eruption path and root proximity; surgical extraction likely indicated.',
      medium: 'Likely impacted tooth. CBCT or periapical X-ray advised to assess angulation and surgical risk.',
      low:    'Possible impaction or ectopic positioning. Monitor eruption over 6 months; refer if symptomatic.',
    },
  },
  Infection: {
    color: '#a855f7',
    sev: 'Severe',
    rec: {
      high:   'Periapical abscess/lesion confirmed. Urgent Root Canal Treatment (RCT) or extraction required; antibiotic cover advised.',
      medium: 'Likely periapical infection. Vitality testing and periapical X-ray to confirm; commence antibiotics if symptomatic.',
      low:    'Possible periapical shadow. Monitor and recheck in 4–6 weeks; clinical symptoms should guide further management.',
    },
  },
};

/** Ordered severity levels for sorting / display */
export const SEVERITY_ORDER: Record<string, number> = {
  None: 0,
  Moderate: 1,
  High: 2,
  Severe: 3,
  Extreme: 4,
};
