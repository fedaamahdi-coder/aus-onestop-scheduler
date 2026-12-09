import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  DAYS,
  DAY_LABELS,
  Member,
  ORIENTATION_SLOTS,
  ScheduleGrid,
  TimeSlot,
  WOW_SLOTS,
  WeekDates,
  WorkspaceState,
} from '../types';
import { computeMemberHours, makeCellKey } from './scheduler';

const PDF_STATE_MARKER = 'ONESTOP_WS_B64:';

function encodeStateBase64(state: WorkspaceState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeStateBase64(b64: string): WorkspaceState {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as WorkspaceState;
}

function getMemberNameMap(members: Member[]): Map<string, string> {
  return new Map(members.map((m) => [m.id, m.name]));
}

function buildScheduleRows(
  schedule: ScheduleGrid,
  slots: TimeSlot[],
  nameMap: Map<string, string>,
  includeShiftGroups: boolean
): string[][] {
  const rows: string[][] = [];
  let lastGroup = '';

  for (const slot of slots) {
    if (includeShiftGroups && slot.shiftGroup && slot.shiftGroup !== lastGroup) {
      rows.push([slot.shiftGroup, '', '', '', '']);
      lastGroup = slot.shiftGroup;
    }
    const row = [slot.label];
    for (const day of DAYS) {
      const ids = schedule[makeCellKey(day, slot.id)] ?? [];
      const names = ids.map((id) => nameMap.get(id) ?? id).join(', ');
      row.push(names || '—');
    }
    rows.push(row);
  }
  return rows;
}

function dayHeaders(dates: WeekDates): string[] {
  return [
    'Time / Day',
    ...DAYS.map((d) => `${DAY_LABELS[d]} (${dates[d]})`),
  ];
}

/** Generates Members-only PDF (NO hours, NO OT, NO AUS IDs) */
export function buildMembersPdf(state: WorkspaceState): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const nameMap = getMemberNameMap(state.members);

  // Page 1: Orientation Week
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(30, 29, 27);
  doc.text(`AUS One Stop — Orientation Week Schedule (${state.semesterLabel})`, 40, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(92, 87, 79);
  doc.text('Members Copy — 1-hour shifts (8:00 AM – 5:00 PM)', 40, 56);

  autoTable(doc, {
    startY: 70,
    head: [dayHeaders(state.orientationDates)],
    body: buildScheduleRows(state.orientationSchedule, ORIENTATION_SLOTS, nameMap, true),
    theme: 'grid',
    headStyles: { fillColor: [200, 90, 63], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9.5, cellPadding: 6, textColor: [30, 29, 27] },
    didParseCell: (data) => {
      const text = String(data.cell.raw ?? '');
      if (text.startsWith('Shift ')) {
        data.cell.styles.fillColor = [246, 231, 226];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  // Page 2: Week of Welcome
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(30, 29, 27);
  doc.text(`AUS One Stop — Week of Welcome Schedule (${state.semesterLabel})`, 40, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(92, 87, 79);
  doc.text('Members Copy — 1h 15m class-aligned shifts', 40, 56);

  autoTable(doc, {
    startY: 70,
    head: [dayHeaders(state.wowDates)],
    body: buildScheduleRows(state.wowSchedule, WOW_SLOTS, nameMap, false),
    theme: 'grid',
    headStyles: { fillColor: [200, 90, 63], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 10, cellPadding: 8, textColor: [30, 29, 27] },
  });

  return doc;
}

/** Generates Head Edition PDF (includes AUS IDs, Hours, OT, Extra Helpers, and embedded workspace metadata) */
export function buildHeadPdf(state: WorkspaceState): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const nameMap = getMemberNameMap(state.members);
  const oHours = computeMemberHours(state.members, state.orientationSchedule, ORIENTATION_SLOTS);
  const wHours = computeMemberHours(state.members, state.wowSchedule, WOW_SLOTS);

  // Embed workspace JSON in PDF metadata so re-uploading this PDF restores editable state
  doc.setProperties({
    title: `AUS One Stop Head Schedule (${state.semesterLabel})`,
    subject: `${PDF_STATE_MARKER}${encodeStateBase64(state)}`,
    creator: 'AUS One Stop Scheduler',
  });

  // Page 1: Orientation Week + Hours
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 29, 27);
  doc.text(`AUS One Stop (HEAD EDITION) — Orientation Week (${state.semesterLabel})`, 40, 38);

  autoTable(doc, {
    startY: 52,
    head: [dayHeaders(state.orientationDates)],
    body: buildScheduleRows(state.orientationSchedule, ORIENTATION_SLOTS, nameMap, true),
    theme: 'grid',
    headStyles: { fillColor: [200, 90, 63], textColor: 255 },
    styles: { fontSize: 8.5, cellPadding: 4.5, textColor: [30, 29, 27] },
    didParseCell: (data) => {
      if (String(data.cell.raw ?? '').startsWith('Shift ')) {
        data.cell.styles.fillColor = [246, 231, 226];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  // Page 2: Week of Welcome
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 29, 27);
  doc.text(`AUS One Stop (HEAD EDITION) — Week of Welcome (${state.semesterLabel})`, 40, 38);

  autoTable(doc, {
    startY: 52,
    head: [dayHeaders(state.wowDates)],
    body: buildScheduleRows(state.wowSchedule, WOW_SLOTS, nameMap, false),
    theme: 'grid',
    headStyles: { fillColor: [200, 90, 63], textColor: 255 },
    styles: { fontSize: 9.5, cellPadding: 7, textColor: [30, 29, 27] },
  });

  // Page 3: 2-Week Hours & Payroll Summary (with AUS IDs + Extra Helpers)
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 29, 27);
  doc.text(`AUS One Stop (HEAD EDITION) — 2-Week Hours & AUS ID Summary (${state.semesterLabel})`, 40, 38);

  const summaryRows: string[][] = state.members.map((m) => {
    const oh = oHours[m.id] ?? 0;
    const wh = wHours[m.id] ?? 0;
    const regTotal = Number((oh + wh).toFixed(2));
    const otTotal = Number((m.orientationOT + m.wowOT).toFixed(2));
    const grand = Number((regTotal + otTotal).toFixed(2));
    return [
      m.name,
      m.ausId || '—',
      'One Stop Member',
      String(oh),
      String(wh),
      String(regTotal),
      String(otTotal),
      String(grand),
    ];
  });

  for (const ex of state.extraHelpers) {
    const grand = Number((ex.hours + ex.ot).toFixed(2));
    summaryRows.push([
      ex.name,
      ex.ausId || '—',
      'Extra Helper',
      '—',
      '—',
      String(ex.hours),
      String(ex.ot),
      String(grand),
    ]);
  }

  autoTable(doc, {
    startY: 56,
    head: [['Name', 'AUS ID', 'Role', 'Orient. Hrs', 'WoW Hrs', 'Total Hrs', 'Total OT', 'Total w/ OT']],
    body: summaryRows,
    theme: 'grid',
    headStyles: { fillColor: [30, 29, 27], textColor: 255 },
    styles: { fontSize: 9.5, cellPadding: 6, textColor: [30, 29, 27] },
  });

  return doc;
}

/** Generates Members-only Excel workbook */
export function buildMembersWorkbook(state: WorkspaceState): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const nameMap = getMemberNameMap(state.members);

  const oSheet = XLSX.utils.aoa_to_sheet([
    dayHeaders(state.orientationDates),
    ...buildScheduleRows(state.orientationSchedule, ORIENTATION_SLOTS, nameMap, true),
  ]);
  const wSheet = XLSX.utils.aoa_to_sheet([
    dayHeaders(state.wowDates),
    ...buildScheduleRows(state.wowSchedule, WOW_SLOTS, nameMap, false),
  ]);

  XLSX.utils.book_append_sheet(wb, oSheet, 'Orientation Week');
  XLSX.utils.book_append_sheet(wb, wSheet, 'Week of Welcome');
  return wb;
}

/** Generates Head Edition Excel workbook (with Hours/AUS IDs + embedded WorkspaceJSON sheet) */
export function buildHeadWorkbook(state: WorkspaceState): XLSX.WorkBook {
  const wb = buildMembersWorkbook(state);
  const oHours = computeMemberHours(state.members, state.orientationSchedule, ORIENTATION_SLOTS);
  const wHours = computeMemberHours(state.members, state.wowSchedule, WOW_SLOTS);

  const summaryData: (string | number)[][] = [
    ['Name', 'AUS ID', 'Role', 'Orientation Hrs', 'Orientation OT', 'WoW Hrs', 'WoW OT', 'Total Hrs', 'Total w/ OT', 'Notes'],
    ...state.members.map((m) => {
      const oh = oHours[m.id] ?? 0;
      const wh = wHours[m.id] ?? 0;
      const reg = Number((oh + wh).toFixed(2));
      const grand = Number((reg + m.orientationOT + m.wowOT).toFixed(2));
      return [m.name, m.ausId, 'One Stop Member', oh, m.orientationOT, wh, m.wowOT, reg, grand, m.notes];
    }),
    ...state.extraHelpers.map((ex) => [
      ex.name,
      ex.ausId,
      'Extra Helper',
      0,
      0,
      0,
      0,
      ex.hours,
      Number((ex.hours + ex.ot).toFixed(2)),
      ex.notes,
    ]),
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Head Hours Summary');

  // Store lossless JSON backup in a dedicated sheet so re-uploading Excel restores everything
  const jsonStr = JSON.stringify(state);
  const chunkSize = 30000;
  const chunks: string[][] = [['WorkspaceJSON']];
  for (let i = 0; i < jsonStr.length; i += chunkSize) {
    chunks.push([jsonStr.slice(i, i + chunkSize)]);
  }
  const metaSheet = XLSX.utils.aoa_to_sheet(chunks);
  XLSX.utils.book_append_sheet(wb, metaSheet, '_WorkspaceData');

  return wb;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadJsonWorkspace(state: WorkspaceState) {
  const slug = state.semesterLabel.replace(/\s+/g, '_');
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `AUS_OneStop_Workspace_${slug}.json`);
}

export function downloadMembersPdf(state: WorkspaceState) {
  const slug = state.semesterLabel.replace(/\s+/g, '_');
  const doc = buildMembersPdf(state);
  doc.save(`AUS_OneStop_Members_Schedule_${slug}.pdf`);
}

export function downloadHeadPdf(state: WorkspaceState) {
  const slug = state.semesterLabel.replace(/\s+/g, '_');
  const doc = buildHeadPdf(state);
  doc.save(`AUS_OneStop_Head_Schedule_${slug}.pdf`);
}

export function downloadMembersExcel(state: WorkspaceState) {
  const slug = state.semesterLabel.replace(/\s+/g, '_');
  const wb = buildMembersWorkbook(state);
  XLSX.writeFile(wb, `AUS_OneStop_Members_Schedule_${slug}.xlsx`);
}

export function downloadHeadExcel(state: WorkspaceState) {
  const slug = state.semesterLabel.replace(/\s+/g, '_');
  const wb = buildHeadWorkbook(state);
  XLSX.writeFile(wb, `AUS_OneStop_Head_Schedule_${slug}.xlsx`);
}

/** Downloads a single ZIP containing two folders: Head/ and Members/ */
export async function downloadSplitZip(state: WorkspaceState) {
  const slug = state.semesterLabel.replace(/\s+/g, '_');
  const zip = new JSZip();
  const headFolder = zip.folder('Head')!;
  const membersFolder = zip.folder('Members')!;

  // Members folder (schedule only — no hours, no OT, no AUS IDs)
  const membersPdfBytes = buildMembersPdf(state).output('arraybuffer');
  const membersXlsxBytes = XLSX.write(buildMembersWorkbook(state), {
    type: 'array',
    bookType: 'xlsx',
  });
  membersFolder.file(`AUS_OneStop_Members_Schedule_${slug}.pdf`, membersPdfBytes);
  membersFolder.file(`AUS_OneStop_Members_Schedule_${slug}.xlsx`, membersXlsxBytes);

  // Head folder (full schedule + hours + AUS IDs + JSON workspace backup)
  const headPdfBytes = buildHeadPdf(state).output('arraybuffer');
  const headXlsxBytes = XLSX.write(buildHeadWorkbook(state), {
    type: 'array',
    bookType: 'xlsx',
  });
  headFolder.file(`AUS_OneStop_Head_Schedule_${slug}.pdf`, headPdfBytes);
  headFolder.file(`AUS_OneStop_Head_Schedule_${slug}.xlsx`, headXlsxBytes);
  headFolder.file(`AUS_OneStop_Workspace_${slug}.json`, JSON.stringify(state, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `AUS_OneStop_Package_${slug}.zip`);
}

/** Restores a WorkspaceState from an uploaded JSON, Excel (.xlsx), or app-generated PDF file */
export async function importWorkspaceFile(file: File): Promise<WorkspaceState> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text) as WorkspaceState;
    if (!parsed || !Array.isArray(parsed.members)) {
      throw new Error('This JSON file is not a valid AUS One Stop workspace.');
    }
    return parsed;
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const metaSheet = wb.Sheets['_WorkspaceData'];
    if (!metaSheet) {
      throw new Error(
        'This Excel file does not contain embedded One Stop workspace data. Please upload the Head Edition Excel (.xlsx) exported by this app, or the .json workspace file.'
      );
    }
    const rows = XLSX.utils.sheet_to_json<string[]>(metaSheet, { header: 1 });
    const jsonStr = rows
      .slice(1)
      .map((r) => r[0] ?? '')
      .join('');
    const parsed = JSON.parse(jsonStr) as WorkspaceState;
    if (!parsed || !Array.isArray(parsed.members)) {
      throw new Error('Embedded workspace data in Excel file is corrupted.');
    }
    return parsed;
  }

  if (ext === 'pdf') {
    const buf = await file.arrayBuffer();
    const raw = new TextDecoder('latin1').decode(buf);
    const markerIdx = raw.indexOf(PDF_STATE_MARKER);
    if (markerIdx === -1) {
      throw new Error(
        'This PDF does not contain embedded One Stop workspace data. Only Head Edition PDFs exported by this app can be re-imported directly. Otherwise, upload your .json workspace file.'
      );
    }
    const after = raw.slice(markerIdx + PDF_STATE_MARKER.length);
    const match = after.match(/^([A-Za-z0-9+/=]+)/);
    if (!match) {
      throw new Error('Could not read embedded workspace metadata from this PDF.');
    }
    return decodeStateBase64(match[1]);
  }

  throw new Error('Unsupported file type. Please upload a .json, .xlsx, or Head Edition .pdf file.');
}
