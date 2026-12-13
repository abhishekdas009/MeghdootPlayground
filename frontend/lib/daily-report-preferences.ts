export type DailyReportTab = "category-breakdown" | "status-merger" | "training-mom";
export type DefaultTabPreference = DailyReportTab | "remember-last";
export type ReportDateFormat = "dd-MMM-yyyy" | "dd-MM-yyyy";
export type TableDensity = "comfortable" | "compact";
export type StatusEmailTableTheme = "classic" | "salesforce-blue";
export type CategorySortOrder = "count-desc" | "count-asc" | "alpha-asc" | "original";

export interface DailyReportGeneralPreferences {
  defaultTab: DefaultTabPreference;
  lastActiveTab: DailyReportTab;
  dateFormat: ReportDateFormat;
  tableDensity: TableDensity;
}

export interface StatusReportPreferences {
  managerName: string;
  ccEmails: string;
  subjectPrefix: string;
  openingLine: string;
  signatureText: string;
  includeKpiSnapshot: boolean;
  includeZeroStatusRows: boolean;
  emailTableTheme: StatusEmailTableTheme;
  mergedPreviewPageSize: 25 | 50 | 100;
  showDuplicateStats: boolean;
}

export interface CategoryBreakdownPreferences {
  defaultReportMode: "UCPG" | "CPSD";
  autoTitleCase: boolean;
  normalizeVariations: boolean;
  skipHeaderRow: boolean;
  sortBy: CategorySortOrder;
  decimalPlaces: 0 | 1 | 2;
  bandedRows: boolean;
  showDataBars: boolean;
  showCumulative: boolean;
  groupOthersThreshold: 0 | 5 | 10;
  categoryAlign: "center" | "left";
  numberAlign: "center" | "right";
  headerCategory: string;
  headerCount: string;
  headerPercentage: string;
  headerCumulative: string;
  autoSyncPreferences: boolean;
}

export interface TrainingMomPreferences {
  defaultMode: "SDE" | "CP";
  recipientName: string;
  recipientEmail: string;
  ccEmails: string;
  startTime: string;
  endTime: string;
  defaultIncludeCP: boolean;
  defaultIncludeFSL: boolean;
}

export interface DailyReportPreferences {
  version: 1;
  general: DailyReportGeneralPreferences;
  statusReport: StatusReportPreferences;
  categoryBreakdown: CategoryBreakdownPreferences;
  trainingMom: TrainingMomPreferences;
  updatedAt?: string;
}

export type DailyReportPreferenceSection =
  | "general"
  | "statusReport"
  | "categoryBreakdown"
  | "trainingMom";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DAILY_REPORT_PREFERENCES_STORAGE_KEY = "meghdoot_daily_report_preferences_v1";

export const DEFAULT_DAILY_REPORT_PREFERENCES: DailyReportPreferences = {
  version: 1,
  general: {
    defaultTab: "category-breakdown",
    lastActiveTab: "category-breakdown",
    dateFormat: "dd-MMM-yyyy",
    tableDensity: "comfortable",
  },
  statusReport: {
    managerName: "@soumyakanta.routray@bluestarindia.com Sir",
    ccEmails:
      "hemaldivecha@bluestarindia.com,shalini.awasthi@bluestarindia.com,serviceithd@bluestarindia.com",
    subjectPrefix: "Daily Support Ticket Summary",
    openingLine:
      "Please find attached the Support Ticket Summary Report for {{date}}, including the summary snapshot and detailed case-level status report.",
    signatureText: "",
    includeKpiSnapshot: true,
    includeZeroStatusRows: true,
    emailTableTheme: "classic",
    mergedPreviewPageSize: 25,
    showDuplicateStats: true,
  },
  categoryBreakdown: {
    defaultReportMode: "UCPG",
    autoTitleCase: true,
    normalizeVariations: true,
    skipHeaderRow: true,
    sortBy: "count-desc",
    decimalPlaces: 2,
    bandedRows: false,
    showDataBars: true,
    showCumulative: false,
    groupOthersThreshold: 0,
    categoryAlign: "center",
    numberAlign: "center",
    headerCategory: "Category",
    headerCount: "No. of Issues",
    headerPercentage: "Percentage",
    headerCumulative: "Cumulative %",
    autoSyncPreferences: true,
  },
  trainingMom: {
    defaultMode: "SDE",
    recipientName: "@Soumyakanta Routray Sir",
    recipientEmail: "soumyakanta.routray@bluestarindia.com",
    ccEmails: "",
    startTime: "11:00 AM",
    endTime: "12:30 PM",
    defaultIncludeCP: false,
    defaultIncludeFSL: false,
  },
};

function getBrowserStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
}

function pickString(val: unknown, fallback: string): string {
  return typeof val === "string" ? val : fallback;
}

function pickNonEmptyString(val: unknown, fallback: string): string {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function pickBoolean(val: unknown, fallback: boolean): boolean {
  return typeof val === "boolean" ? val : fallback;
}

function pickEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function pickNumberChoice<T extends number>(
  val: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof val === "number" && (allowed as readonly number[]).includes(val)
    ? (val as T)
    : fallback;
}

export function cloneDefaultPreferences(): DailyReportPreferences {
  return {
    version: 1,
    general: { ...DEFAULT_DAILY_REPORT_PREFERENCES.general },
    statusReport: { ...DEFAULT_DAILY_REPORT_PREFERENCES.statusReport },
    categoryBreakdown: { ...DEFAULT_DAILY_REPORT_PREFERENCES.categoryBreakdown },
    trainingMom: { ...DEFAULT_DAILY_REPORT_PREFERENCES.trainingMom },
  };
}

export function normalizeEmailListString(raw: string): string {
  if (!raw.trim()) return "";
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const part of raw.split(/[,;\n\r]+/)) {
    const email = part.trim();
    if (!email) continue;
    const key = email.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(email);
  }
  return cleaned.join(",");
}

export function sanitizeDailyReportPreferences(raw: unknown): DailyReportPreferences {
  const defaults = cloneDefaultPreferences();
  const root = asRecord(raw);
  const g = asRecord(root.general);
  const sr = asRecord(root.statusReport);
  const cb = asRecord(root.categoryBreakdown);
  const mom = asRecord(root.trainingMom);

  const sanitized: DailyReportPreferences = {
    version: 1,
    general: {
      defaultTab: pickEnum(
        g.defaultTab,
        ["category-breakdown", "status-merger", "training-mom", "remember-last"] as const,
        defaults.general.defaultTab
      ),
      lastActiveTab: pickEnum(
        g.lastActiveTab,
        ["category-breakdown", "status-merger", "training-mom"] as const,
        defaults.general.lastActiveTab
      ),
      dateFormat: pickEnum(
        g.dateFormat,
        ["dd-MMM-yyyy", "dd-MM-yyyy"] as const,
        defaults.general.dateFormat
      ),
      tableDensity: pickEnum(
        g.tableDensity,
        ["comfortable", "compact"] as const,
        defaults.general.tableDensity
      ),
    },
    statusReport: {
      managerName: pickNonEmptyString(sr.managerName, defaults.statusReport.managerName),
      ccEmails:
        typeof sr.ccEmails === "string"
          ? normalizeEmailListString(sr.ccEmails)
          : defaults.statusReport.ccEmails,
      subjectPrefix: pickNonEmptyString(sr.subjectPrefix, defaults.statusReport.subjectPrefix),
      openingLine: pickNonEmptyString(sr.openingLine, defaults.statusReport.openingLine),
      signatureText: pickString(sr.signatureText, defaults.statusReport.signatureText).trimEnd(),
      includeKpiSnapshot: pickBoolean(
        sr.includeKpiSnapshot,
        defaults.statusReport.includeKpiSnapshot
      ),
      includeZeroStatusRows: pickBoolean(
        sr.includeZeroStatusRows,
        defaults.statusReport.includeZeroStatusRows
      ),
      emailTableTheme: pickEnum(
        sr.emailTableTheme,
        ["classic", "salesforce-blue"] as const,
        defaults.statusReport.emailTableTheme
      ),
      mergedPreviewPageSize: pickNumberChoice(
        sr.mergedPreviewPageSize,
        [25, 50, 100] as const,
        defaults.statusReport.mergedPreviewPageSize
      ),
      showDuplicateStats: pickBoolean(
        sr.showDuplicateStats,
        defaults.statusReport.showDuplicateStats
      ),
    },
    categoryBreakdown: {
      defaultReportMode: pickEnum(
        cb.defaultReportMode,
        ["UCPG", "CPSD"] as const,
        defaults.categoryBreakdown.defaultReportMode
      ),
      autoTitleCase: pickBoolean(cb.autoTitleCase, defaults.categoryBreakdown.autoTitleCase),
      normalizeVariations: pickBoolean(
        cb.normalizeVariations,
        defaults.categoryBreakdown.normalizeVariations
      ),
      skipHeaderRow: pickBoolean(cb.skipHeaderRow, defaults.categoryBreakdown.skipHeaderRow),
      sortBy: pickEnum(
        cb.sortBy,
        ["count-desc", "count-asc", "alpha-asc", "original"] as const,
        defaults.categoryBreakdown.sortBy
      ),
      decimalPlaces: pickNumberChoice(
        cb.decimalPlaces,
        [0, 1, 2] as const,
        defaults.categoryBreakdown.decimalPlaces
      ),
      bandedRows: pickBoolean(cb.bandedRows, defaults.categoryBreakdown.bandedRows),
      showDataBars: pickBoolean(cb.showDataBars, defaults.categoryBreakdown.showDataBars),
      showCumulative: pickBoolean(cb.showCumulative, defaults.categoryBreakdown.showCumulative),
      groupOthersThreshold: pickNumberChoice(
        cb.groupOthersThreshold,
        [0, 5, 10] as const,
        defaults.categoryBreakdown.groupOthersThreshold
      ),
      categoryAlign: pickEnum(
        cb.categoryAlign,
        ["center", "left"] as const,
        defaults.categoryBreakdown.categoryAlign
      ),
      numberAlign: pickEnum(
        cb.numberAlign,
        ["center", "right"] as const,
        defaults.categoryBreakdown.numberAlign
      ),
      headerCategory: pickNonEmptyString(
        cb.headerCategory,
        defaults.categoryBreakdown.headerCategory
      ),
      headerCount: pickNonEmptyString(cb.headerCount, defaults.categoryBreakdown.headerCount),
      headerPercentage: pickNonEmptyString(
        cb.headerPercentage,
        defaults.categoryBreakdown.headerPercentage
      ),
      headerCumulative: pickNonEmptyString(
        cb.headerCumulative,
        defaults.categoryBreakdown.headerCumulative
      ),
      autoSyncPreferences: pickBoolean(
        cb.autoSyncPreferences,
        defaults.categoryBreakdown.autoSyncPreferences
      ),
    },
    trainingMom: {
      defaultMode: pickEnum(
        mom.defaultMode,
        ["SDE", "CP"] as const,
        defaults.trainingMom.defaultMode
      ),
      recipientName: pickNonEmptyString(
        mom.recipientName,
        defaults.trainingMom.recipientName
      ),
      recipientEmail: pickNonEmptyString(
        mom.recipientEmail,
        defaults.trainingMom.recipientEmail
      ),
      ccEmails:
        typeof mom.ccEmails === "string"
          ? normalizeEmailListString(mom.ccEmails)
          : defaults.trainingMom.ccEmails,
      startTime: pickNonEmptyString(mom.startTime, defaults.trainingMom.startTime),
      endTime: pickNonEmptyString(mom.endTime, defaults.trainingMom.endTime),
      defaultIncludeCP: pickBoolean(
        mom.defaultIncludeCP,
        defaults.trainingMom.defaultIncludeCP
      ),
      defaultIncludeFSL: pickBoolean(
        mom.defaultIncludeFSL,
        defaults.trainingMom.defaultIncludeFSL
      ),
    },
  };

  if (typeof root.updatedAt === "string" && root.updatedAt.trim()) {
    sanitized.updatedAt = root.updatedAt;
  }

  return sanitized;
}

export function loadDailyReportPreferences(storage?: StorageLike): DailyReportPreferences {
  const store = getBrowserStorage(storage);
  if (!store) return cloneDefaultPreferences();

  try {
    const raw = store.getItem(DAILY_REPORT_PREFERENCES_STORAGE_KEY);
    if (!raw) return cloneDefaultPreferences();
    return sanitizeDailyReportPreferences(JSON.parse(raw));
  } catch {
    return cloneDefaultPreferences();
  }
}

export function saveDailyReportPreferences(
  prefs: DailyReportPreferences,
  storage?: StorageLike
): DailyReportPreferences {
  const sanitized = sanitizeDailyReportPreferences({
    ...prefs,
    updatedAt: new Date().toISOString(),
  });
  const store = getBrowserStorage(storage);
  if (store) {
    try {
      store.setItem(DAILY_REPORT_PREFERENCES_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota errors
    }
  }
  return sanitized;
}

export function resetDailyReportPreferences(
  section?: DailyReportPreferenceSection,
  storage?: StorageLike
): DailyReportPreferences {
  const defaults = cloneDefaultPreferences();
  if (!section) {
    const store = getBrowserStorage(storage);
    if (store) {
      try {
        store.removeItem(DAILY_REPORT_PREFERENCES_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    return defaults;
  }

  const current = loadDailyReportPreferences(storage);
  const next: DailyReportPreferences = {
    ...current,
    [section]: { ...defaults[section] },
  };
  return saveDailyReportPreferences(next, storage);
}

export function countCustomizedPreferences(prefs: DailyReportPreferences): number {
  const defaults = DEFAULT_DAILY_REPORT_PREFERENCES;
  let count = 0;

  if (prefs.general.defaultTab !== defaults.general.defaultTab) count++;
  if (prefs.general.dateFormat !== defaults.general.dateFormat) count++;
  if (prefs.general.tableDensity !== defaults.general.tableDensity) count++;

  (Object.keys(defaults.statusReport) as (keyof StatusReportPreferences)[]).forEach((key) => {
    if (prefs.statusReport[key] !== defaults.statusReport[key]) count++;
  });
  (Object.keys(defaults.categoryBreakdown) as (keyof CategoryBreakdownPreferences)[]).forEach(
    (key) => {
      if (prefs.categoryBreakdown[key] !== defaults.categoryBreakdown[key]) count++;
    }
  );
  (Object.keys(defaults.trainingMom) as (keyof TrainingMomPreferences)[]).forEach((key) => {
    if (prefs.trainingMom[key] !== defaults.trainingMom[key]) count++;
  });

  return count;
}

export function resolveInitialDailyReportTab(
  urlTab: string | null,
  prefs: DailyReportPreferences
): DailyReportTab {
  if (urlTab === "category-breakdown" || urlTab === "status-merger" || urlTab === "training-mom") {
    return urlTab;
  }
  if (prefs.general.defaultTab === "remember-last") {
    return prefs.general.lastActiveTab;
  }
  return prefs.general.defaultTab;
}

export function formatReportDateByPreference(
  format: ReportDateFormat,
  date: Date = new Date()
): string {
  if (format === "dd-MM-yyyy") {
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }
  return date
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    .replace(/ /g, "-");
}

export function resolveEmailRecipients(managerName: string, ccEmails: string): {
  toEmail: string;
  toDisplay: string;
  hasSirSuffix: boolean;
  ccList: string[];
  ccJoinedForMailto: string;
  ccDisplay: string;
} {
  const trimmedManager = managerName.trim();
  const hasSirSuffix = /\bSir\s*$/i.test(trimmedManager);
  const toDisplay = trimmedManager.replace(/\s+Sir\s*$/i, "").trim();
  const toEmail = toDisplay.replace(/^@/, "").trim();
  const normalizedCc = normalizeEmailListString(ccEmails);
  const ccList = normalizedCc ? normalizedCc.split(",") : [];

  return {
    toEmail,
    toDisplay: toDisplay || trimmedManager,
    hasSirSuffix,
    ccList,
    ccJoinedForMailto: ccList.join(","),
    ccDisplay: ccList.join(", "),
  };
}

export function interpolateReportTemplate(template: string, reportDate: string): string {
  return template.replace(/\{\{\s*date\s*\}\}/gi, reportDate);
}

// ── Table Preview Builders & Filters ────────────────────────────────────────

export interface StatusReportCounts {
  closed: number;
  waiting: number;
  open: number;
  inProgress: number;
  pendingClosure: number;
  internal: number;
  reopened: number;
  autoClosed: number;
  total: number;
}

export type StatusRowTone = "total" | "success" | "warning" | "info" | "purple" | "danger" | "slate";

export interface StatusSummaryTableRow {
  key: string;
  label: string;
  count: number;
  percentage: number;
  percentageLabel: string;
  tone: StatusRowTone;
  isSummaryRow: boolean;
}

export function formatStatusPercent(count: number, total: number): string {
  if (total <= 0) return "0.00%";
  return `${((count / total) * 100).toFixed(2)}%`;
}

export function buildStatusSummaryRows(
  reportData: StatusReportCounts,
  includeZeroStatusRows = true
): StatusSummaryTableRow[] {
  const baseRows: Omit<StatusSummaryTableRow, "percentage" | "percentageLabel">[] = [
    {
      key: "raised",
      label: "Tickets Raised",
      count: reportData.total,
      tone: "total",
      isSummaryRow: true,
    },
    {
      key: "closed",
      label: "Closed",
      count: reportData.closed,
      tone: "success",
      isSummaryRow: false,
    },
    {
      key: "waiting",
      label: "Waiting for User Information",
      count: reportData.waiting,
      tone: "warning",
      isSummaryRow: false,
    },
    {
      key: "open",
      label: "Open",
      count: reportData.open,
      tone: "danger",
      isSummaryRow: false,
    },
    {
      key: "inProgress",
      label: "In Progress",
      count: reportData.inProgress,
      tone: "info",
      isSummaryRow: false,
    },
    {
      key: "pendingClosure",
      label: "Resolved - Pending Closure",
      count: reportData.pendingClosure,
      tone: "purple",
      isSummaryRow: false,
    },
    {
      key: "internal",
      label: "Internal Clarification",
      count: reportData.internal,
      tone: "slate",
      isSummaryRow: false,
    },
    {
      key: "reopened",
      label: "Reopened Cases",
      count: reportData.reopened,
      tone: "warning",
      isSummaryRow: false,
    },
    {
      key: "autoClosed",
      label: "Auto Closed",
      count: reportData.autoClosed,
      tone: "slate",
      isSummaryRow: false,
    },
    {
      key: "total",
      label: "Total",
      count: reportData.total,
      tone: "total",
      isSummaryRow: true,
    },
  ];

  return baseRows
    .filter((row) => row.isSummaryRow || includeZeroStatusRows || row.count > 0)
    .map((row) => {
      const percentage =
        reportData.total > 0 ? Number(((row.count / reportData.total) * 100).toFixed(2)) : 0;
      return {
        ...row,
        percentage,
        percentageLabel: formatStatusPercent(row.count, reportData.total),
      };
    });
}

export function buildStatusSummaryMarkdown(rows: StatusSummaryTableRow[]): string {
  const lines = [
    "| Ticket Status | Count | % |",
    "| :--- | :---: | :---: |",
    ...rows.map((r) => `| ${r.label} | ${r.count} | ${r.percentageLabel} |`),
  ];
  return lines.join("\n");
}

export function buildStatusSummaryTsv(rows: StatusSummaryTableRow[]): string {
  const lines = [
    "Ticket Status\tCount\t%",
    ...rows.map((r) => `${r.label}\t${r.count}\t${r.percentageLabel}`),
  ];
  return lines.join("\n");
}

export function buildStatusSummaryHtml(
  rows: StatusSummaryTableRow[],
  theme: StatusEmailTableTheme = "salesforce-blue"
): string {
  const isBlue = theme === "salesforce-blue";
  const headerBg = isBlue ? "#0176D3" : "#f8fafc";
  const headerColor = isBlue ? "#FFFFFF" : "#0f172a";
  const borderColor = isBlue ? "#1e293b" : "#cbd5e1";

  const bodyHtml = rows
    .map((r, idx) => {
      const bg = r.isSummaryRow
        ? isBlue
          ? "#e0f2fe"
          : "#ffffff"
        : isBlue && idx % 2 === 1
          ? "#f8fafc"
          : "#ffffff";
      const weight = r.isSummaryRow ? "bold" : "normal";
      return `<tr style="background-color: ${bg}; border-bottom: 1px solid ${borderColor};">
        <td style="padding: 8px 12px; border: 1px solid ${borderColor}; font-weight: ${weight};">${r.label}</td>
        <td style="padding: 8px 12px; border: 1px solid ${borderColor}; text-align: center; font-weight: ${weight};">${r.count}</td>
        <td style="padding: 8px 12px; border: 1px solid ${borderColor}; text-align: right; font-weight: ${weight};">${r.percentageLabel}</td>
      </tr>`;
    })
    .join("");

  return `<table style="width: 100%; max-width: 650px; border-collapse: collapse; font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 14px; text-align: left;">
    <thead>
      <tr style="background-color: ${headerBg}; color: ${headerColor}; border-bottom: 1px solid ${borderColor};">
        <th style="padding: 8px 12px; border: 1px solid ${borderColor}; font-weight: bold;">Ticket Status</th>
        <th style="padding: 8px 12px; border: 1px solid ${borderColor}; font-weight: bold; text-align: center;">Count</th>
        <th style="padding: 8px 12px; border: 1px solid ${borderColor}; font-weight: bold; text-align: right;">%</th>
      </tr>
    </thead>
    <tbody>${bodyHtml}</tbody>
  </table>`;
}

export interface MergedSheetModel {
  headers: string[];
  rows: string[][];
  totalRows: number;
  rawInputRows: number;
  duplicatesRemoved: number;
  statusColumnIndex: number;
  caseNumberColumnIndex: number;
  statusCounts: Array<{ status: string; count: number }>;
}

function normalizeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export function detectStatusColumnIndex(headers: string[], rows: string[][]): number {
  const exactIdx = headers.findIndex((h) => {
    const clean = h.toLowerCase().replace(/[^a-z0-9]/g, "");
    return clean === "status" || clean === "casestatus" || clean === "ticketstatus";
  });
  if (exactIdx !== -1) return exactIdx;

  const partialIdx = headers.findIndex((h) => h.toLowerCase().includes("status"));
  if (partialIdx !== -1) return partialIdx;

  // Fallback heuristic across sample rows
  const knownStatuses = /^(closed|open|in progress|waiting|pending|resolved|internal|reopen|autoclose|auto closed)/i;
  for (let col = 0; col < headers.length; col++) {
    let matches = 0;
    const sampleSize = Math.min(rows.length, 25);
    for (let r = 0; r < sampleSize; r++) {
      if (knownStatuses.test(rows[r]?.[col] ?? "")) matches++;
    }
    if (matches > 0 && matches >= Math.ceil(sampleSize / 3)) return col;
  }

  return -1;
}

export function detectCaseNumberColumnIndex(headers: string[]): number {
  const idx = headers.findIndex((h) => {
    const clean = h.toLowerCase().replace(/[^a-z0-9]/g, "");
    return (
      clean === "casenumber" ||
      clean === "caseid" ||
      clean === "ticketnumber" ||
      clean === "supportrequestnumber"
    );
  });
  if (idx !== -1) return idx;
  return headers.findIndex((h) => h.toLowerCase().includes("case"));
}

export function parseMergedSheetPreviewModel(
  mergedData: unknown[][] | null,
  rawInputRows = 0
): MergedSheetModel {
  if (!mergedData || mergedData.length === 0) {
    return {
      headers: [],
      rows: [],
      totalRows: 0,
      rawInputRows: 0,
      duplicatesRemoved: 0,
      statusColumnIndex: -1,
      caseNumberColumnIndex: -1,
      statusCounts: [],
    };
  }

  const headers = (mergedData[0] ?? []).map((cell, idx) => {
    const str = normalizeCell(cell);
    return str || `Column ${idx + 1}`;
  });

  const colCount = headers.length;
  const rows = mergedData.slice(1).map((row) =>
    Array.from({ length: colCount }, (_, idx) => normalizeCell(row?.[idx]))
  );

  const statusColumnIndex = detectStatusColumnIndex(headers, rows);
  const caseNumberColumnIndex = detectCaseNumberColumnIndex(headers);

  const statusMap = new Map<string, number>();
  if (statusColumnIndex !== -1) {
    for (const row of rows) {
      const val = row[statusColumnIndex] || "Unspecified";
      statusMap.set(val, (statusMap.get(val) ?? 0) + 1);
    }
  }

  const statusCounts = Array.from(statusMap.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count || a.status.localeCompare(b.status));

  const effectiveRaw = Math.max(rows.length, rawInputRows);

  return {
    headers,
    rows,
    totalRows: rows.length,
    rawInputRows: effectiveRaw,
    duplicatesRemoved: Math.max(0, effectiveRaw - rows.length),
    statusColumnIndex,
    caseNumberColumnIndex,
    statusCounts,
  };
}

export function filterAndSortMergedRows(
  rows: string[][],
  options: {
    searchQuery?: string;
    statusFilter?: string;
    statusColumnIndex?: number;
    sortColumnIndex?: number | null;
    sortDirection?: "asc" | "desc";
  } = {}
): string[][] {
  const query = (options.searchQuery ?? "").trim().toLowerCase();
  const statusFilter = options.statusFilter ?? "ALL";
  const statusCol = options.statusColumnIndex ?? -1;

  const filtered = rows.filter((row) => {
    if (statusFilter !== "ALL" && statusCol !== -1) {
      const cellStatus = row[statusCol] || "Unspecified";
      if (cellStatus.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
    }

    if (query) {
      return row.some((cell) => cell.toLowerCase().includes(query));
    }

    return true;
  });

  const sortCol = options.sortColumnIndex;
  if (sortCol === null || sortCol === undefined || sortCol < 0) {
    return filtered;
  }

  const dir = options.sortDirection === "desc" ? -1 : 1;
  return [...filtered].sort((a, b) => {
    const valA = a[sortCol] ?? "";
    const valB = b[sortCol] ?? "";
    const numA = Number(valA);
    const numB = Number(valB);
    if (valA !== "" && valB !== "" && !Number.isNaN(numA) && !Number.isNaN(numB)) {
      return (numA - numB) * dir;
    }
    return valA.localeCompare(valB, undefined, { numeric: true, sensitivity: "base" }) * dir;
  });
}
