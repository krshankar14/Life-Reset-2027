import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import {
  addDays,
  calculateTaskCompletion,
  formatDateIN,
  formatDurationMinutes,
  toISODate,
} from '../lib/utils';
import type { AppDataBundle } from '../types/models';

export const BACKUP_SCHEMA_VERSION = '1.0.0';

export type ExportPeriodPreset =
  | 'today'
  | '7d'
  | '30d'
  | '90d'
  | 'month'
  | 'year'
  | 'all'
  | 'custom';

export interface ExportOptions {
  period: ExportPeriodPreset;
  customStart?: string;
  customEnd?: string;
  includeMenstrual: boolean;
  includeWellnessReflections: boolean;
  includeChildren: boolean;
  includePrivateNotes: boolean;
}

export function resolveExportDateRange(options: ExportOptions): {
  start: string | null;
  end: string | null;
  label: string;
} {
  const today = toISODate();
  switch (options.period) {
    case 'today':
      return { start: today, end: today, label: `Today (${formatDateIN(today)})` };
    case '7d':
      return {
        start: addDays(today, -6),
        end: today,
        label: `Last 7 Days (${formatDateIN(addDays(today, -6))} – ${formatDateIN(today)})`,
      };
    case '30d':
      return {
        start: addDays(today, -29),
        end: today,
        label: `Last 30 Days (${formatDateIN(addDays(today, -29))} – ${formatDateIN(today)})`,
      };
    case '90d':
      return {
        start: addDays(today, -89),
        end: today,
        label: `Last 90 Days (${formatDateIN(addDays(today, -89))} – ${formatDateIN(today)})`,
      };
    case 'month': {
      const mStart = `${today.slice(0, 7)}-01`;
      return {
        start: mStart,
        end: today,
        label: `This Month (${formatDateIN(mStart)} – ${formatDateIN(today)})`,
      };
    }
    case 'year': {
      const yStart = `${today.slice(0, 4)}-01-01`;
      return {
        start: yStart,
        end: today,
        label: `This Year (${formatDateIN(yStart)} – ${formatDateIN(today)})`,
      };
    }
    case 'custom': {
      const s = options.customStart || addDays(today, -29);
      const e = options.customEnd || today;
      return {
        start: s,
        end: e,
        label: `${formatDateIN(s)} – ${formatDateIN(e)}`,
      };
    }
    default:
      return { start: null, end: null, label: 'All Recorded History' };
  }
}

function inRange(dateStr: string | undefined, start: string | null, end: string | null): boolean {
  if (!start || !end) return true;
  if (!dateStr) return true;
  const iso = dateStr.slice(0, 10);
  return iso >= start && iso <= end;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Strips timestamps/secrets and produces a clean, portable JSON backup object.
 */
export function buildPortableBundle(raw: AppDataBundle): AppDataBundle {
  const sanitizeRecord = <T extends object>(rec: T): T => {
    const copy = { ...rec } as Record<string, unknown>;
    delete copy.createdAt;
    delete copy.updatedAt;
    return copy as T;
  };
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profile: raw.profile ? sanitizeRecord(raw.profile) : null,
    childProfiles: raw.childProfiles.map(sanitizeRecord),
    phases: raw.phases.map(sanitizeRecord),
    tasks: raw.tasks.map(sanitizeRecord),
    wellnessCheckIns: raw.wellnessCheckIns.map(sanitizeRecord),
    sleepLogs: raw.sleepLogs.map(sanitizeRecord),
    caffeineLogs: raw.caffeineLogs.map(sanitizeRecord),
    mealPlans: raw.mealPlans.map(sanitizeRecord),
    groceryItems: raw.groceryItems.map(sanitizeRecord),
    menstrualCycles: raw.menstrualCycles.map(sanitizeRecord),
    childRoutines: raw.childRoutines.map(sanitizeRecord),
    notes: raw.notes.map(sanitizeRecord),
    reminders: raw.reminders.map(sanitizeRecord),
    weeklyReviews: raw.weeklyReviews.map(sanitizeRecord),
  };
}

export function countBundleRecords(bundle: AppDataBundle): number {
  return (
    bundle.childProfiles.length +
    bundle.phases.length +
    bundle.tasks.length +
    bundle.wellnessCheckIns.length +
    bundle.sleepLogs.length +
    bundle.caffeineLogs.length +
    bundle.mealPlans.length +
    bundle.groceryItems.length +
    bundle.menstrualCycles.length +
    bundle.childRoutines.length +
    bundle.notes.length +
    bundle.reminders.length +
    bundle.weeklyReviews.length
  );
}

/**
 * Downloads a real versioned JSON backup file (zero tokens or credentials).
 */
export function downloadJsonBackup(bundle: AppDataBundle, prefix = 'life-reset-2027-backup'): number {
  const portable = buildPortableBundle(bundle);
  const blob = new Blob([JSON.stringify(portable, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `${prefix}-${toISODate()}.json`);
  return countBundleRecords(portable);
}

/**
 * RFC-4180 CSV encoder.
 */
function toCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const escape = (val: string | number | boolean | null | undefined) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
}

export function buildCsvSheets(
  bundle: AppDataBundle,
  options: ExportOptions
): Record<string, string> {
  const { start, end } = resolveExportDateRange(options);
  const sheets: Record<string, string> = {};

  const filteredTasks = bundle.tasks.filter((t) => inRange(t.dueDate, start, end));
  sheets['tasks.csv'] = toCsv(
    ['id', 'title', 'category', 'checklistType', 'priority', 'dueDate', 'dueTime', 'status', 'estimatedMinutes', 'isEssential'],
    filteredTasks.map((t) => [
      t.id,
      t.title,
      t.category,
      t.checklistType,
      t.priority,
      t.dueDate || '',
      t.dueTime || '',
      t.status,
      t.estimatedMinutes ?? '',
      t.isEssential ? 'yes' : 'no',
    ])
  );

  const filteredSleep = bundle.sleepLogs.filter(
    (s) =>
      inRange(s.date, start, end) &&
      (options.includeChildren || s.subjectId === 'self')
  );
  sheets['sleep-logs.csv'] = toCsv(
    ['date', 'subject', 'sleepStart', 'wakeUp', 'durationMinutes', 'sleepQuality', 'morningEnergy', 'notes'],
    filteredSleep.map((s) => [
      s.date,
      s.subjectName,
      s.sleepStart,
      s.wakeUp,
      s.durationMinutes,
      s.sleepQuality ?? '',
      s.morningEnergy ?? '',
      s.notes || '',
    ])
  );

  const filteredCaffeine = bundle.caffeineLogs.filter((c) => inRange(c.date, start, end));
  sheets['caffeine-logs.csv'] = toCsv(
    ['date', 'time', 'beverageType', 'servings', 'estimatedMg', 'caffeineUnknown', 'reason'],
    filteredCaffeine.map((c) => [
      c.date,
      c.time,
      c.beverageType,
      c.servings,
      c.caffeineUnknown ? 'unknown' : c.estimatedMg ?? '',
      c.caffeineUnknown ? 'yes' : 'no',
      c.reason || '',
    ])
  );

  const filteredMeals = bundle.mealPlans.filter((m) => inRange(m.date, start, end));
  sheets['meal-plans.csv'] = toCsv(
    ['weekStartDate', 'dayOfWeek', 'mealType', 'title', 'timing', 'ingredients'],
    filteredMeals.map((m) => [
      m.weekStartDate,
      m.dayOfWeek,
      m.mealType,
      m.title,
      m.timing || '',
      (m.ingredients || []).join('; '),
    ])
  );

  if (options.includeWellnessReflections) {
    const filteredWellness = bundle.wellnessCheckIns.filter((w) => inRange(w.date, start, end));
    sheets['wellness-checkins.csv'] = toCsv(
      ['date', 'energyMode', 'mood', 'stress', 'physicalEnergy', 'waterGlasses', 'movementMinutes', 'personalWellbeingMinutes', 'reflectionPositive'],
      filteredWellness.map((w) => [
        w.date,
        w.energyMode,
        w.mood ?? '',
        w.stress ?? '',
        w.physicalEnergy ?? '',
        w.waterGlasses ?? '',
        w.movementMinutes ?? '',
        w.personalWellbeingMinutes ?? '',
        w.reflectionPositive || '',
      ])
    );
  }

  if (options.includeMenstrual) {
    const filteredCycles = bundle.menstrualCycles.filter((c) => inRange(c.startDate, start, end));
    sheets['menstrual-cycles-private.csv'] = toCsv(
      ['startDate', 'endDate', 'flowIntensity', 'symptoms', 'symptomIntensity', 'notes'],
      filteredCycles.map((c) => [
        c.startDate,
        c.endDate || '',
        c.flowIntensity,
        (c.symptoms || []).join('; '),
        c.symptomIntensity ?? '',
        c.notes || '',
      ])
    );
  }

  if (options.includePrivateNotes) {
    const exportableNotes = bundle.notes.filter(
      (n) => n.includeInExport && inRange(n.date, start, end)
    );
    sheets['notes-exportable.csv'] = toCsv(
      ['date', 'module', 'title', 'content', 'tags', 'pinned', 'important'],
      exportableNotes.map((n) => [
        n.date,
        n.module,
        n.title || '',
        n.content,
        (n.tags || []).join('; '),
        n.pinned ? 'yes' : 'no',
        n.important ? 'yes' : 'no',
      ])
    );
  }

  return sheets;
}

export function downloadCsvExport(
  bundle: AppDataBundle,
  sheetKey: string,
  options: ExportOptions
): number {
  const sheets = buildCsvSheets(bundle, options);
  const content = sheets[sheetKey] || sheets['tasks.csv'];
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `life-reset-2027-${sheetKey}`);
  return Math.max(0, content.split('\r\n').length - 1);
}

/**
 * Generates a real downloadable ZIP complete archive (JSON + CSV sheets + manifest).
 */
export async function downloadZipArchive(
  bundle: AppDataBundle,
  options: ExportOptions
): Promise<number> {
  const zip = new JSZip();
  const portable = buildPortableBundle(bundle);
  const { label } = resolveExportDateRange(options);
  zip.file('backup-complete.json', JSON.stringify(portable, null, 2));

  const csvFolder = zip.folder('csv-reports');
  const sheets = buildCsvSheets(bundle, options);
  if (csvFolder) {
    for (const [name, content] of Object.entries(sheets)) {
      csvFolder.file(name, content);
    }
  }

  const manifest = [
    'Life Reset 2027 — Personal Data Archive',
    `Generated: ${formatDateIN(toISODate())} (${new Date().toISOString()})`,
    `Schema Version: ${BACKUP_SCHEMA_VERSION}`,
    `CSV Report Window: ${label}`,
    `Includes Menstrual CSV: ${options.includeMenstrual ? 'Yes' : 'No'}`,
    `Includes Mental Wellness CSV: ${options.includeWellnessReflections ? 'Yes' : 'No'}`,
    `Includes Children Sleep CSV: ${options.includeChildren ? 'Yes' : 'No'}`,
    `Includes Opt-in Notes CSV: ${options.includePrivateNotes ? 'Yes' : 'No'}`,
    '',
    'Note: backup-complete.json contains your full structured snapshot for restoring inside Life Reset 2027.',
  ].join('\n');
  zip.file('manifest.txt', manifest);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `life-reset-2027-archive-${toISODate()}.zip`);
  return countBundleRecords(portable);
}

/**
 * Generates a real downloadable, clean A4 PDF report using jsPDF + jspdf-autotable
 * following Section 40 (branding, date, period, TOC, summary, clean tables, sensitive toggles, page numbers).
 */
export function downloadPdfReport(
  bundle: AppDataBundle,
  options: ExportOptions
): number {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { start, end, label } = resolveExportDateRange(options);
  const todayFormatted = formatDateIN(toISODate());

  const tasksInPeriod = bundle.tasks.filter((t) => inRange(t.dueDate, start, end));
  const sleepInPeriod = bundle.sleepLogs.filter(
    (s) =>
      inRange(s.date, start, end) &&
      (options.includeChildren || s.subjectId === 'self')
  );
  const caffeineInPeriod = bundle.caffeineLogs.filter((c) => inRange(c.date, start, end));
  const wellnessInPeriod = bundle.wellnessCheckIns.filter((w) => inRange(w.date, start, end));
  const cyclesInPeriod = bundle.menstrualCycles.filter((c) => inRange(c.startDate, start, end));
  const exportNotes = bundle.notes.filter(
    (n) => n.includeInExport && inRange(n.date, start, end)
  );

  // Header Banner
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Life Reset 2027 — Personal Lifestyle Report', 14, 13);
  doc.setFontSize(9.5);
  doc.text('Rebuild. Restore. Rise.  |  Health. Mind. Family. Growth. Independence.', 14, 20);
  doc.text(`Generated: ${todayFormatted}  |  Period: ${label}`, 14, 25);

  doc.setTextColor(51, 65, 85);
  let y = 36;

  // Profile & Table of Contents
  doc.setFontSize(12);
  doc.text(`Prepared for: ${bundle.profile?.preferredName || 'Personal Account'}`, 14, y);
  y += 6;
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const includedSections = [
    '1. Summary Metrics',
    '2. Roadmap Phases',
    '3. Tasks & Checklists',
    '4. Sleep Logs',
    '5. Caffeine Logs',
    options.includeWellnessReflections ? '6. Wellness Check-Ins' : null,
    options.includeMenstrual ? '7. Private Menstrual Health Records' : null,
    options.includePrivateNotes ? '8. Export-Enabled Private Notes' : null,
  ].filter(Boolean) as string[];
  doc.text(`Contents: ${includedSections.join('  •  ')}`, 14, y, { maxWidth: 182 });
  y += 10;

  // 1. Summary Metrics
  const taskComp = calculateTaskCompletion(tasksInPeriod);
  const selfSleep = sleepInPeriod.filter((s) => s.subjectId === 'self');
  const avgSleep = selfSleep.length
    ? formatDurationMinutes(
        Math.round(selfSleep.reduce((s, x) => s + x.durationMinutes, 0) / selfSleep.length)
      )
    : 'Not logged';

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(11);
  doc.text('1. Summary Metrics', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    head: [['Domain', 'Recorded Summary']],
    body: [
      [
        'Applicable Tasks',
        taskComp.percentage !== null
          ? `${taskComp.completed}/${taskComp.applicable} completed (${taskComp.percentage}%) · ${taskComp.skipped} skipped`
          : 'No applicable tasks in period',
      ],
      ['Self Sleep Logs', `${selfSleep.length} nights recorded · Average: ${avgSleep}`],
      [
        'Caffeine Entries',
        `${caffeineInPeriod.length} entries (${caffeineInPeriod.reduce((s, c) => s + c.servings, 0)} servings)`,
      ],
      ['Roadmap Phases', `${bundle.phases.length} configured phases`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [13, 118, 110], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [51, 65, 85] },
    margin: { left: 14, right: 14 },
  });

  // 2. Roadmap Phases
  autoTable(doc, {
    startY: (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ? ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8)
      : 90,
    head: [['Phase', 'Title', 'Timeline', 'Status', 'Milestones Done']],
    body:
      bundle.phases.length > 0
        ? bundle.phases.map((p) => {
            const total = p.milestones?.length || 0;
            const done = (p.milestones || []).filter((m) => m.completed).length;
            return [`Phase ${p.phaseNumber}`, p.title, p.timeline, p.status, `${done}/${total}`];
          })
        : [['—', 'No phases recorded yet', '—', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [13, 118, 110], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    margin: { left: 14, right: 14 },
  });

  // 3. Tasks
  autoTable(doc, {
    startY: ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 8,
    head: [['Due Date', 'Task', 'Category', 'Priority', 'Status']],
    body:
      tasksInPeriod.length > 0
        ? tasksInPeriod.slice(0, 60).map((t) => [
            formatDateIN(t.dueDate),
            t.title,
            t.category,
            t.priority,
            t.status,
          ])
        : [['—', 'No tasks in selected period', '—', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [13, 118, 110], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // 4. Sleep
  autoTable(doc, {
    startY: ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 8,
    head: [['Wake Date', 'Person', 'Bedtime', 'Wake-up', 'Duration', 'Quality']],
    body:
      sleepInPeriod.length > 0
        ? sleepInPeriod.slice(0, 50).map((s) => [
            formatDateIN(s.date),
            s.subjectName,
            s.sleepStart,
            s.wakeUp,
            formatDurationMinutes(s.durationMinutes),
            s.sleepQuality ? `${s.sleepQuality}/5` : '—',
          ])
        : [['—', 'No sleep logs in selected period', '—', '—', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // 5. Caffeine
  autoTable(doc, {
    startY: ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 8,
    head: [['Date', 'Time', 'Beverage', 'Servings', 'Est. mg']],
    body:
      caffeineInPeriod.length > 0
        ? caffeineInPeriod.slice(0, 50).map((c) => [
            formatDateIN(c.date),
            c.time,
            c.beverageType,
            String(c.servings),
            c.caffeineUnknown ? 'Unknown' : c.estimatedMg !== undefined ? `${c.estimatedMg} mg` : '—',
          ])
        : [['—', 'No caffeine logs in selected period', '—', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [217, 119, 6], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // Optional 6: Wellness
  if (options.includeWellnessReflections) {
    autoTable(doc, {
      startY: ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 8,
      head: [['Date', 'Energy Mode', 'Mood', 'Stress', 'Reset Min', 'Positive Step']],
      body:
        wellnessInPeriod.length > 0
          ? wellnessInPeriod.slice(0, 40).map((w) => [
              formatDateIN(w.date),
              w.energyMode,
              w.mood ? `${w.mood}/5` : '—',
              w.stress ? `${w.stress}/5` : '—',
              w.personalWellbeingMinutes !== undefined ? `${w.personalWellbeingMinutes}m` : '—',
              w.reflectionPositive || '—',
            ])
          : [['—', 'No wellness check-ins in period', '—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: [139, 92, 246], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
    });
  }

  // Optional 7: Menstrual (Strictly opt-in)
  if (options.includeMenstrual) {
    autoTable(doc, {
      startY: ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 8,
      head: [['Start Date', 'End Date', 'Flow', 'Symptoms', 'Notes']],
      body:
        cyclesInPeriod.length > 0
          ? cyclesInPeriod.map((c) => [
              formatDateIN(c.startDate),
              c.endDate ? formatDateIN(c.endDate) : 'Ongoing / Not logged',
              c.flowIntensity,
              (c.symptoms || []).join(', ') || '—',
              c.notes || '—',
            ])
          : [['—', 'No menstrual records in period', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: [219, 39, 119], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
    });
  }

  // Optional 8: Private Notes (Only notes explicitly marked includeInExport)
  if (options.includePrivateNotes) {
    autoTable(doc, {
      startY: ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 8,
      head: [['Date', 'Module', 'Title', 'Note Content']],
      body:
        exportNotes.length > 0
          ? exportNotes.map((n) => [
              formatDateIN(n.date),
              n.module,
              n.title || '—',
              n.content.slice(0, 400),
            ])
          : [['—', 'No notes marked as export-enabled in period', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: [13, 148, 136], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
    });
  }

  // Add page numbers & calm medical disclaimer footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Personal lifestyle record only · Not medical diagnosis or clinical advice.',
      14,
      290
    );
    doc.text(`Page ${i} of ${pageCount}`, 196, 290, { align: 'right' });
  }

  doc.save(`life-reset-2027-report-${toISODate()}.pdf`);
  return tasksInPeriod.length + sleepInPeriod.length + caffeineInPeriod.length + wellnessInPeriod.length;
}

/**
 * Validates and previews an uploaded JSON backup file before applying Merge or Replace.
 */
export interface ImportPreviewResult {
  valid: boolean;
  error?: string;
  bundle?: AppDataBundle;
  totalRecords: number;
  countsByCollection: Record<string, number>;
  duplicateCount: number;
}

export function parseAndValidateBackupJson(
  rawText: string,
  currentBundle: AppDataBundle
): ImportPreviewResult {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppDataBundle>;
    if (!parsed || typeof parsed !== 'object') {
      return {
        valid: false,
        error: 'The file does not contain a valid JSON object.',
        totalRecords: 0,
        countsByCollection: {},
        duplicateCount: 0,
      };
    }

    const arrayKeys = [
      'childProfiles',
      'phases',
      'tasks',
      'wellnessCheckIns',
      'sleepLogs',
      'caffeineLogs',
      'mealPlans',
      'groceryItems',
      'menstrualCycles',
      'childRoutines',
      'notes',
      'reminders',
      'weeklyReviews',
    ] as const;

    const normalized: AppDataBundle = {
      schemaVersion: typeof parsed.schemaVersion === 'string' ? parsed.schemaVersion : '1.0.0',
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      profile: parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : null,
      childProfiles: Array.isArray(parsed.childProfiles) ? parsed.childProfiles : [],
      phases: Array.isArray(parsed.phases) ? parsed.phases : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      wellnessCheckIns: Array.isArray(parsed.wellnessCheckIns) ? parsed.wellnessCheckIns : [],
      sleepLogs: Array.isArray(parsed.sleepLogs) ? parsed.sleepLogs : [],
      caffeineLogs: Array.isArray(parsed.caffeineLogs) ? parsed.caffeineLogs : [],
      mealPlans: Array.isArray(parsed.mealPlans) ? parsed.mealPlans : [],
      groceryItems: Array.isArray(parsed.groceryItems) ? parsed.groceryItems : [],
      menstrualCycles: Array.isArray(parsed.menstrualCycles) ? parsed.menstrualCycles : [],
      childRoutines: Array.isArray(parsed.childRoutines) ? parsed.childRoutines : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      weeklyReviews: Array.isArray(parsed.weeklyReviews) ? parsed.weeklyReviews : [],
    };

    const countsByCollection: Record<string, number> = {};
    let totalRecords = 0;
    let duplicateCount = 0;

    for (const key of arrayKeys) {
      const incoming = normalized[key];
      const existingIds = new Set(currentBundle[key].map((item) => item.id));
      countsByCollection[key] = incoming.length;
      totalRecords += incoming.length;
      for (const rec of incoming) {
        if (rec && typeof rec === 'object' && 'id' in rec && existingIds.has(rec.id)) {
          duplicateCount += 1;
        }
      }
    }

    if (totalRecords === 0 && !normalized.profile) {
      return {
        valid: false,
        error: 'No recognizable Life Reset 2027 records were found in this JSON file.',
        totalRecords: 0,
        countsByCollection,
        duplicateCount: 0,
      };
    }

    return {
      valid: true,
      bundle: normalized,
      totalRecords,
      countsByCollection,
      duplicateCount,
    };
  } catch {
    return {
      valid: false,
      error: 'Could not parse JSON. Please select a valid Life Reset 2027 .json backup file.',
      totalRecords: 0,
      countsByCollection: {},
      duplicateCount: 0,
    };
  }
}
