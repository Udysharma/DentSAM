import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CLASS_DATA, getRec } from '../config/constants';

export interface PdfReportOptions {
  title?: string;
  patientInfo: {
    name: string;
    clinicId?: string | number;
    age?: string | number;
    sex?: string;
    birthDate?: string;
    phone?: string;
    email?: string;
    scanDate?: string;
    totalFindings?: number;
  };
  imageDataUrl?: string;
  findings?: Array<{
    condition: string;
    confidence: string | number;
    severity?: string;
    suggestion?: string;
  }>;
  doctorNotes?: string;
  taggedTeeth?: string[];
  treatmentPlan?: Array<{
    procedureName: string;
    condition: string;
    estCostMin: number;
    estCostMax: number;
  }>;
  customFields?: Array<{ label: string; value: string }>;
  fileName?: string;
}

export function generateDentSamPdfReport(options: PdfReportOptions): jsPDF {
  const doc = new jsPDF();
  const {
    title = 'AI Diagnostic Report',
    patientInfo,
    imageDataUrl,
    findings = [],
    doctorNotes,
    customFields,
  } = options;

  // 1. Header Banner (Dark Slate #0f172a)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 26, 'F');

  // DentSAM Logo Text
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('Dent', 14, 17);

  const dentWidth = doc.getTextWidth('Dent');
  doc.setTextColor(6, 182, 212); // Cyan accent
  doc.text('SAM', 14 + dentWidth, 17);

  const samWidth = doc.getTextWidth('SAM');
  doc.setTextColor(203, 213, 225); // Light slate
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  doc.text(` ${title}`, 14 + dentWidth + samWidth, 17);

  // 2. Patient Information Card
  doc.setDrawColor(226, 232, 240); // slate-200 border
  doc.setFillColor(248, 250, 252); // slate-50 fill
  
  const hasExtraFields = !!(
    patientInfo.phone ||
    patientInfo.email ||
    (customFields && customFields.length > 0) ||
    (options.taggedTeeth && options.taggedTeeth.length > 0)
  );
  const infoCardHeight = hasExtraFields ? 36 : 28;
  
  doc.roundedRect(10, 32, 190, infoCardHeight, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42); // slate-900
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Patient Information', 16, 40);

  doc.setTextColor(71, 85, 105); // slate-600
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  const pName = patientInfo.name || 'Anonymous';
  const pAge = patientInfo.age ? `${patientInfo.age} yrs` : 'N/A';
  const pSex = patientInfo.sex || 'N/A';
  const scanDate = patientInfo.scanDate || new Date().toLocaleDateString();

  doc.text(`Name: ${pName}`, 16, 48);
  doc.text(`Age: ${pAge}  |  Sex: ${pSex}`, 16, 54);

  if (patientInfo.clinicId) {
    doc.text(`Clinic ID: ${patientInfo.clinicId}`, 110, 42);
  }
  doc.text(`Date of Scan: ${scanDate}`, 110, 48);

  if (patientInfo.totalFindings !== undefined) {
    doc.text(`Total Findings: ${patientInfo.totalFindings}`, 110, 54);
  } else if (findings.length > 0) {
    doc.text(`Total Findings: ${findings.length}`, 110, 54);
  }

  if (hasExtraFields) {
    let extraLine = '';
    if (patientInfo.phone) extraLine += `Phone: ${patientInfo.phone}   `;
    if (patientInfo.email) extraLine += `Email: ${patientInfo.email}`;
    if (extraLine) doc.text(extraLine, 16, 61);

    if (customFields && customFields.length > 0) {
      const customStr = customFields.map(f => `${f.label}: ${f.value}`).join('  |  ');
      doc.text(customStr, 110, 61);
    } else if (options.taggedTeeth && options.taggedTeeth.length > 0) {
      doc.text(`Tagged FDI Teeth: ${options.taggedTeeth.map(t => `#${t}`).join(', ')}`, 110, 61);
    }
  } else if (options.taggedTeeth && options.taggedTeeth.length > 0) {
    doc.text(`Tagged FDI Teeth: ${options.taggedTeeth.map(t => `#${t}`).join(', ')}`, 16, 60);
  }

  let currentY = 32 + infoCardHeight + 8;

  // 3. Image Section (If present)
  if (imageDataUrl) {
    try {
      const imgProps = doc.getImageProperties(imageDataUrl);
      const pdfWidth = doc.internal.pageSize.getWidth() - 28;
      const pdfHeight = Math.min((imgProps.height * pdfWidth) / imgProps.width, 110);

      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(10, currentY, 190, pdfHeight + 14, 3, 3, 'FD');

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('X-Ray Analysis', 16, currentY + 8);

      doc.addImage(imageDataUrl, 'JPEG', 14, currentY + 12, pdfWidth, pdfHeight);

      currentY += pdfHeight + 22;
    } catch {
      // Continue gracefully if image rendering fails
    }
  }

  // 4. Detailed Findings Section (autoTable)
  if (findings.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Detailed Findings', 10, currentY);

    const tableRows = findings.map((item, i) => {
      const lk = item.condition;
      const d = CLASS_DATA[lk] || {
        sev: item.severity || 'Unknown',
        rec: item.suggestion || 'Consult Dentist',
      };

      const confVal = typeof item.confidence === 'number'
        ? `${(item.confidence * 100).toFixed(1)}%`
        : item.confidence;

      const suggestion = item.suggestion || (
        typeof item.confidence === 'number' && 'rec' in d && typeof d.rec === 'object'
          ? getRec(d as any, item.confidence)
          : (typeof d.rec === 'string' ? d.rec : 'Consult Dentist')
      );

      return [i + 1, lk, confVal, d.sev, suggestion];
    });

    autoTable(doc, {
      startY: currentY + 4,
      head: [['#', 'Condition', 'Confidence', 'Severity', 'Suggestion']],
      body: tableRows,
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 5, textColor: [71, 85, 105] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 10, right: 10 },
    });

    currentY = (doc as any).lastAutoTable?.finalY || (currentY + 40);
  }

  // 5. Treatment Plan Section (If present)
  if (options.treatmentPlan && options.treatmentPlan.length > 0) {
    currentY += 10;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Recommended AI Treatment Plan & Estimated Costs', 10, currentY);

    const planRows = options.treatmentPlan.map((tp, i) => [
      i + 1,
      tp.condition,
      tp.procedureName,
      `Rs. ${tp.estCostMin.toLocaleString('en-IN')} - Rs. ${tp.estCostMax.toLocaleString('en-IN')}`
    ]);

    const totalMin = options.treatmentPlan.reduce((acc, item) => acc + item.estCostMin, 0);
    const totalMax = options.treatmentPlan.reduce((acc, item) => acc + item.estCostMax, 0);

    planRows.push(['', 'TOTAL ESTIMATED COST', '', `Rs. ${totalMin.toLocaleString('en-IN')} - Rs. ${totalMax.toLocaleString('en-IN')}`]);

    autoTable(doc, {
      startY: currentY + 4,
      head: [['#', 'Condition Target', 'Recommended Procedure', 'Est. Cost Range']],
      body: planRows,
      theme: 'grid',
      headStyles: { fillColor: [6, 182, 212], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 5, textColor: [15, 23, 42] },
      alternateRowStyles: { fillColor: [240, 253, 250] },
      margin: { left: 10, right: 10 },
    });

    currentY = (doc as any).lastAutoTable?.finalY || (currentY + 40);
  }

  // 6. Doctor Notes (If present)
  if (doctorNotes) {
    currentY += 10;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(10, currentY, 190, 20, 3, 3, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text("Doctor's Note / Remarks:", 16, currentY + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(doctorNotes, 16, currentY + 14, { maxWidth: 178 });
  }

  // 6. Footer (Page numbers)
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`Generated by DentSAM AI • Page ${i} of ${pageCount}`, 10, doc.internal.pageSize.getHeight() - 10);
  }

  return doc;
}
