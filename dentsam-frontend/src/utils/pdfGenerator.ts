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

// DentSAM Design Tokens (RGB)
const INK: [number, number, number] = [17, 17, 15];         // #11110f
const BONE: [number, number, number] = [241, 238, 230];     // #f1eee6
const PAPER: [number, number, number] = [233, 229, 220];    // #e9e5dc
const VERMILION: [number, number, number] = [255, 49, 38];  // #ff3126
const MUTED: [number, number, number] = [107, 102, 92];     // #6b665c
const LINE: [number, number, number] = [208, 203, 193];     // #d0cbc1
const WHITE: [number, number, number] = [255, 255, 255];

/**
 * Generates an editorial DentSAM diagnostic, receipt, or quotation PDF
 * aligned cleanly with the Bone / Paper / Ink / Vermilion visual system.
 */
export function generateDentSamPdfReport(options: PdfReportOptions): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  const {
    title = 'AI Diagnostic Report',
    patientInfo,
    imageDataUrl,
    findings = [],
    doctorNotes,
    customFields,
  } = options;

  // ── 1. HEADER BAR (#11110f Obsidian + #ff3126 Vermilion Baseline Rule) ──
  doc.setFillColor(...INK);
  doc.rect(0, 0, pageWidth, 27, 'F');

  doc.setFillColor(...VERMILION);
  doc.rect(0, 27, pageWidth, 0.9, 'F');

  // Orbital DS emblem matching favicon / navbar
  doc.setDrawColor(...BONE);
  doc.setLineWidth(0.35);
  doc.circle(margin + 5, 13.5, 4.6, 'S');
  doc.setFillColor(...VERMILION);
  doc.circle(margin + 8.3, 10.2, 0.9, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BONE);
  doc.text('DS', margin + 5, 14.5, { align: 'center' });

  // Wordmark + Document Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...BONE);
  doc.text('DentSAM', margin + 12.5, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(200, 195, 184);
  doc.text(title.toUpperCase(), margin + 12.5, 19);

  // Right editorial metadata tag
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(180, 175, 164);
  doc.text('CLINICAL DOCUMENT · OPG SYSTEM', pageWidth - margin, 11.5, { align: 'right' });
  doc.setTextColor(...VERMILION);
  doc.text(`DATE ${patientInfo.scanDate || new Date().toLocaleDateString()}`, pageWidth - margin, 17.5, {
    align: 'right',
  });

  // ── 2. SECTION 01 / PATIENT DOSSIER (Sharp Bone Grid) ──
  let currentY = 34;

  const hasExtraRow = Boolean(
    patientInfo.phone ||
      patientInfo.email ||
      (customFields && customFields.length > 0) ||
      (options.taggedTeeth && options.taggedTeeth.length > 0)
  );
  const infoHeight = hasExtraRow ? 34 : 25;

  doc.setFillColor(...BONE);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.35);
  doc.rect(margin, currentY, contentWidth, infoHeight, 'FD');

  // Top vermilion index strip inside dossier card
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...VERMILION);
  doc.text('01 / PATIENT DOSSIER', margin + 4, currentY + 5.5);

  if (patientInfo.clinicId) {
    doc.setTextColor(...INK);
    doc.text(`CLINIC ID #${patientInfo.clinicId}`, pageWidth - margin - 4, currentY + 5.5, { align: 'right' });
  }

  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.2);
  doc.line(margin + 4, currentY + 7.5, pageWidth - margin - 4, currentY + 7.5);

  const pName = patientInfo.name || 'Anonymous Patient';
  const pAge = patientInfo.age ? `${patientInfo.age} yrs` : 'N/A';
  const pSex = patientInfo.sex || 'N/A';
  const findingsCount =
    patientInfo.totalFindings !== undefined ? patientInfo.totalFindings : findings.length;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...INK);
  doc.text(pName, margin + 4, currentY + 13.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`Age: ${pAge}   ·   Sex: ${pSex}`, margin + 4, currentY + 19.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...INK);
  if (findingsCount > 0 || patientInfo.totalFindings !== undefined) {
    doc.text(`FINDINGS DETECTED: ${findingsCount}`, pageWidth - margin - 4, currentY + 13.5, {
      align: 'right',
    });
  }
  if (patientInfo.birthDate) {
    doc.setTextColor(...MUTED);
    doc.text(`DOB: ${patientInfo.birthDate}`, pageWidth - margin - 4, currentY + 19.5, {
      align: 'right',
    });
  }

  if (hasExtraRow) {
    doc.setDrawColor(...LINE);
    doc.line(margin + 4, currentY + 22.5, pageWidth - margin - 4, currentY + 22.5);

    const contactParts: string[] = [];
    if (patientInfo.phone) contactParts.push(`Phone: ${patientInfo.phone}`);
    if (patientInfo.email) contactParts.push(`Email: ${patientInfo.email}`);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    if (contactParts.length > 0) {
      doc.text(contactParts.join('   ·   '), margin + 4, currentY + 28.5);
    }

    if (customFields && customFields.length > 0) {
      const customStr = customFields.map((f) => `${f.label}: ${f.value}`).join('  |  ');
      doc.text(customStr, pageWidth - margin - 4, currentY + 28.5, { align: 'right' });
    } else if (options.taggedTeeth && options.taggedTeeth.length > 0) {
      doc.setFont('courier', 'bold');
      doc.setTextColor(...VERMILION);
      doc.text(
        `FDI TEETH: ${options.taggedTeeth.map((t) => `#${t}`).join(', ')}`,
        pageWidth - margin - 4,
        currentY + 28.5,
        { align: 'right' }
      );
    }
  }

  currentY += infoHeight + 7;

  // ── 3. SECTION 02 / PANORAMIC RADIOGRAPH IMAGE (Obsidian Frame) ──
  if (imageDataUrl) {
    try {
      const imgProps = doc.getImageProperties(imageDataUrl);
      const innerWidth = contentWidth - 4;
      const pdfHeight = Math.min((imgProps.height * innerWidth) / imgProps.width, 96);

      doc.setFillColor(...PAPER);
      doc.setDrawColor(...INK);
      doc.setLineWidth(0.35);
      doc.rect(margin, currentY, contentWidth, pdfHeight + 13, 'FD');

      doc.setFont('courier', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...INK);
      doc.text('02 / ANNOTATED RADIOGRAPH CAPTURE', margin + 4, currentY + 5.5);

      // Dark obsidian mount around OPG X-ray
      doc.setFillColor(9, 9, 8);
      doc.rect(margin + 2, currentY + 8, innerWidth, pdfHeight + 3, 'F');
      doc.addImage(imageDataUrl, 'JPEG', margin + 2.5, currentY + 9, innerWidth - 1, pdfHeight + 1);

      currentY += pdfHeight + 20;
    } catch {
      // Gracefully skip image block if data URL fails to parse
    }
  }

  // ── 4. SECTION 03 / AI FINDINGS LEDGER ──
  if (findings.length > 0) {
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 18;
    }

    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text(imageDataUrl ? '03 / DIAGNOSTIC FINDINGS' : '02 / DIAGNOSTIC FINDINGS', margin, currentY);

    const tableRows = findings.map((item, i) => {
      const lk = item.condition;
      const d = CLASS_DATA[lk] || {
        sev: item.severity || 'Unknown',
        rec: item.suggestion || 'Consult Dentist',
      };

      const confVal =
        typeof item.confidence === 'number'
          ? `${(item.confidence * 100).toFixed(1)}%`
          : String(item.confidence);

      const suggestion =
        item.suggestion ||
        (typeof item.confidence === 'number' && 'rec' in d && typeof d.rec === 'object'
          ? getRec(d as any, item.confidence)
          : typeof d.rec === 'string'
            ? d.rec
            : 'Consult Dentist');

      return [String(i + 1).padStart(2, '0'), lk, confVal, d.sev, suggestion];
    });

    autoTable(doc, {
      startY: currentY + 3,
      head: [['#', 'CONDITION', 'CONF.', 'SEVERITY', 'RECOMMENDATION']],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: INK,
        textColor: BONE,
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: 3.5,
      },
      styles: {
        fontSize: 8.5,
        cellPadding: 3.5,
        textColor: INK,
        fillColor: BONE,
        lineColor: LINE,
        lineWidth: 0.25,
      },
      alternateRowStyles: { fillColor: PAPER },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center', font: 'courier' },
        2: { cellWidth: 18, font: 'courier', fontStyle: 'bold' },
        3: { cellWidth: 26, font: 'courier' },
      },
      margin: { left: margin, right: margin },
    });

    currentY = (doc as any).lastAutoTable?.finalY || currentY + 36;
    currentY += 8;
  }

  // ── 5. TREATMENT PLAN & COST QUOTATION LEDGER ──
  if (options.treatmentPlan && options.treatmentPlan.length > 0) {
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 18;
    }

    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text('TREATMENT PROCEDURES & INR QUOTATION', margin, currentY);

    const planRows = options.treatmentPlan.map((tp, i) => [
      String(i + 1).padStart(2, '0'),
      tp.condition,
      tp.procedureName,
      `Rs. ${tp.estCostMin.toLocaleString('en-IN')} - Rs. ${tp.estCostMax.toLocaleString('en-IN')}`,
    ]);

    const totalMin = options.treatmentPlan.reduce((acc, item) => acc + item.estCostMin, 0);
    const totalMax = options.treatmentPlan.reduce((acc, item) => acc + item.estCostMax, 0);

    autoTable(doc, {
      startY: currentY + 3,
      head: [['#', 'TARGET CONDITION', 'RECOMMENDED PROCEDURE', 'EST. COST RANGE (INR)']],
      body: planRows,
      foot: [
        [
          '',
          'TOTAL ESTIMATED COST',
          '',
          `Rs. ${totalMin.toLocaleString('en-IN')} - Rs. ${totalMax.toLocaleString('en-IN')}`,
        ],
      ],
      theme: 'grid',
      headStyles: {
        fillColor: INK,
        textColor: BONE,
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: 3.5,
      },
      footStyles: {
        fillColor: INK,
        textColor: WHITE,
        fontStyle: 'bold',
        fontSize: 8.5,
        cellPadding: 3.5,
      },
      styles: {
        fontSize: 8.5,
        cellPadding: 3.5,
        textColor: INK,
        fillColor: BONE,
        lineColor: LINE,
        lineWidth: 0.25,
      },
      alternateRowStyles: { fillColor: PAPER },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center', font: 'courier' },
        3: { cellWidth: 48, font: 'courier', halign: 'right' },
      },
      margin: { left: margin, right: margin },
    });

    currentY = (doc as any).lastAutoTable?.finalY || currentY + 36;
    currentY += 8;
  }

  // ── 6. CLINICAL NOTES BLOCK (Warm Paper + Vermilion Accent Rule) ──
  if (doctorNotes) {
    const wrapped = doc.splitTextToSize(doctorNotes, contentWidth - 12);
    const blockHeight = Math.max(18, 10 + wrapped.length * 4.5);

    if (currentY + blockHeight > pageHeight - 18) {
      doc.addPage();
      currentY = 18;
    }

    doc.setFillColor(...PAPER);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.rect(margin, currentY, contentWidth, blockHeight, 'FD');

    doc.setFillColor(...VERMILION);
    doc.rect(margin, currentY, 1.4, blockHeight, 'F');

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...INK);
    doc.text("CLINICIAN'S NOTE / REMARKS", margin + 5, currentY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(wrapped, margin + 5, currentY + 11.5);
  }

  // ── 7. EDITORIAL FOOTER ──
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text('DENTSAM · AI DENTAL RADIOGRAPH WORKSPACE', margin, pageHeight - 8);
    doc.text(
      `PAGE ${String(i).padStart(2, '0')} / ${String(pageCount).padStart(2, '0')}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  return doc;
}
