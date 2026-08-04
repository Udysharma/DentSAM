export interface TreatmentProcedure {
  id: string;
  condition: string;
  procedureName: string;
  description: string;
  estCostMin: number;
  estCostMax: number;
  selected: boolean;
  notes?: string;
}

export const ANOMALY_PROCEDURES: Record<string, { procedureName: string; description: string; estCostMin: number; estCostMax: number }> = {
  'Caries': {
    procedureName: 'Composite Restorative Filling',
    description: 'Minimal invasive tooth-colored resin restoration of dental cavity.',
    estCostMin: 120,
    estCostMax: 220,
  },
  'Infection': {
    procedureName: 'Root Canal Therapy (RCT) & Endodontic Treatment',
    description: 'Debridement, root canal disinfections, and antibiotic therapeutic cover.',
    estCostMin: 650,
    estCostMax: 1100,
  },
  'BDC-BDR': {
    procedureName: 'Crown Buildup / Surgical Root Extraction',
    description: 'Clinical probing and restoration or traumatic root extraction.',
    estCostMin: 750,
    estCostMax: 1400,
  },
  'Fractured Teeth': {
    procedureName: 'Post & Core + Full Coverage Dental Crown',
    description: 'Pulp vitality evaluation, composite core buildup, and porcelain-fused crown.',
    estCostMin: 850,
    estCostMax: 1500,
  },
  'Impacted Teeth': {
    procedureName: 'Surgical Wisdom Tooth Extraction / Ortho Evaluation',
    description: 'Surgical exposure or extraction under local anesthesia.',
    estCostMin: 350,
    estCostMax: 650,
  },
  'Healthy Teeth': {
    procedureName: 'Routine Prophylaxis & Preventive Fluoride Treatment',
    description: 'Professional hygiene scaling, polishing, and preventive evaluation.',
    estCostMin: 80,
    estCostMax: 150,
  },
};

export function generateTreatmentPlanFromDetections(
  detections: Array<{ label: string | number; conf: number }>
): TreatmentProcedure[] {
  const plans: TreatmentProcedure[] = [];
  const countMap: Record<string, number> = {};

  detections.forEach((det, idx) => {
    const labelStr = typeof det.label === 'number' ? Object.keys(ANOMALY_PROCEDURES)[det.label] || 'Caries' : det.label;
    if (labelStr === 'Healthy Teeth') return; // Skip healthy teeth in treatment recommendations

    countMap[labelStr] = (countMap[labelStr] || 0) + 1;
    const config = ANOMALY_PROCEDURES[labelStr] || ANOMALY_PROCEDURES['Caries'];

    plans.push({
      id: `proc_${idx}_${Date.now()}`,
      condition: `${labelStr} #${countMap[labelStr]}`,
      procedureName: config.procedureName,
      description: config.description,
      estCostMin: config.estCostMin,
      estCostMax: config.estCostMax,
      selected: true,
    });
  });

  return plans;
}
