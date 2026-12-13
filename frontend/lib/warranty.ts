import Papa from "papaparse";

export const WARRANTY_EXPORT_HEADERS = [
  "Warranty_Term__r.WarrantyTermName",
  "Installation_date_operator__c",
  "Installation_From__c",
  "Installation_To__c",
  "Warranty_Term__r.WarrantyDuration",
  "Warranty_Term__r.WarrantyUnitOfTime",
  "Branch_Operator__c",
  "Branch__c",
  "Model_Operator__c",
  "Modals__c",
] as const;

export const REQUIRED_WARRANTY_HEADERS = [
  "Warranty_Term__r.WarrantyTermName",
  "Warranty_Term__r.WarrantyDuration",
  "Warranty_Term__r.WarrantyUnitOfTime",
] as const;

type WarrantyExportHeader = (typeof WARRANTY_EXPORT_HEADERS)[number];

export type BranchOperator = "IN" | "NOT IN";

export interface ParsedWarrantyCondition {
  sourceRow: number;
  termName: string;
  duration: number;
  unitOfTime: string;
  installationDateOperator: string | null;
  installationFrom: Date | null;
  installationTo: Date | null;
  branchOperator: BranchOperator | null;
  branches: string | null;
  modelOperator: string | null;
  models: string | null;
  modelAliases: string[];
}

export interface WarrantyImportSummary {
  rows: number;
  modelAliases: number;
  unrestrictedModelRules: number;
  dateRestrictedRules: number;
  delimiter: "CSV" | "tab-separated";
}

export interface WarrantyImportParseResult {
  conditions: ParsedWarrantyCondition[];
  errors: string[];
  warnings: string[];
  summary: WarrantyImportSummary | null;
}

export interface ParsedFinderDate {
  date: Date;
  isoDate: string;
}

const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const ISO_DATE_PATTERN = /^(\d{4})([-/])(\d{2})\2(\d{2})$/;
const FINDER_DATE_PATTERN = /^(\d{2})([-/])(\d{2})\2(\d{4})$/;
const MODEL_WHITESPACE = /[\s\u00A0]+/g;

// Characters that Windows-1252 maps outside the ISO-8859-1 byte range.
// This lets us repair UTF-8 text that was previously decoded as Windows-1252
// (for example, `â€œ80-on-80â€` back to `“80-on-80”`).
const WINDOWS_1252_EXTENDED_BYTES = new Map<number, number>([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84],
  [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88],
  [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
  [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93],
  [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
  [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f],
]);

export function repairWarrantyText(value: string): string {
  // Avoid altering correctly encoded strings. `â`, `Ã`, and `Â` are the
  // tell-tale leading characters of this kind of corruption.
  if (!/[âÃÂ]/.test(value)) return value;

  const bytes: number[] = [];
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint === undefined) return value;

    if (codePoint <= 0xff) {
      bytes.push(codePoint);
      continue;
    }

    const windows1252Byte = WINDOWS_1252_EXTENDED_BYTES.get(codePoint);
    if (windows1252Byte === undefined) return value;
    bytes.push(windows1252Byte);
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    return value;
  }
}

function cleanCell(value: unknown): string {
  return typeof value === "string" ? repairWarrantyText(value).trim() : "";
}

function createUtcDate(year: number, month: number, day: number): Date | null {
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDateParts(
  value: string,
  pattern: RegExp,
  yearIndex: number,
  monthIndex: number,
  dayIndex: number,
): ParsedFinderDate | null {
  const match = value.match(pattern);
  if (!match) return null;

  const year = Number.parseInt(match[yearIndex] ?? "", 10);
  const month = Number.parseInt(match[monthIndex] ?? "", 10);
  const day = Number.parseInt(match[dayIndex] ?? "", 10);
  const date = createUtcDate(year, month, day);

  return date ? { date, isoDate: toIsoDate(date) } : null;
}

const EXTENDED_ISO_PATTERN = /^(\d{4})([-/])(\d{1,2})\2(\d{1,2})(?:[T\s].*)?$/;
const EXTENDED_FINDER_PATTERN = /^(\d{1,2})([-/])(\d{1,2})\2(\d{4})(?:[T\s].*)?$/;

export function parseImportDate(value: string): ParsedFinderDate | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(EXTENDED_ISO_PATTERN);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1] ?? "", 10);
    const month = Number.parseInt(isoMatch[3] ?? "", 10);
    const day = Number.parseInt(isoMatch[4] ?? "", 10);
    const date = createUtcDate(year, month, day);
    if (date) return { date, isoDate: toIsoDate(date) };
  }

  const finderMatch = trimmed.match(EXTENDED_FINDER_PATTERN);
  if (finderMatch) {
    const day = Number.parseInt(finderMatch[1] ?? "", 10);
    const month = Number.parseInt(finderMatch[3] ?? "", 10);
    const year = Number.parseInt(finderMatch[4] ?? "", 10);
    const date = createUtcDate(year, month, day);
    if (date) return { date, isoDate: toIsoDate(date) };
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const date = createUtcDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate());
    if (date) return { date, isoDate: toIsoDate(date) };
  }

  return null;
}

export function parseFinderInstallationDate(value: string): ParsedFinderDate | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  // 1. Check DD-MM-YYYY or DD/MM/YYYY anywhere in string (typical Indian format)
  const dmyMatch = trimmed.match(/(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})/);
  if (dmyMatch && dmyMatch[1] && dmyMatch[2] && dmyMatch[3]) {
    const day = Number.parseInt(dmyMatch[1], 10);
    const month = Number.parseInt(dmyMatch[2], 10);
    const year = Number.parseInt(dmyMatch[3], 10);
    const date = createUtcDate(year, month, day);
    if (date) return { date, isoDate: toIsoDate(date) };
  }
  // 2. Check YYYY-MM-DD or YYYY/MM/DD anywhere in string
  const ymdMatch = trimmed.match(/(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})/);
  if (ymdMatch && ymdMatch[1] && ymdMatch[2] && ymdMatch[3]) {
    const year = Number.parseInt(ymdMatch[1], 10);
    const month = Number.parseInt(ymdMatch[2], 10);
    const day = Number.parseInt(ymdMatch[3], 10);
    const date = createUtcDate(year, month, day);
    if (date) return { date, isoDate: toIsoDate(date) };
  }
  return null;
}

/**
 * Warranty exports use BO-/BI- as brand prefixes for the same product code.
 * Store and search the product code once so BO-IA718DCU, BI-IA718DCU, and
 * IA718DCU all resolve to IA718DCU.
 */
export function normalizeWarrantyModel(value: string): string {
  return value.trim().toUpperCase().replace(MODEL_WHITESPACE, "");
}

export const DEFAULT_WARRANTY_BRANCHES: readonly string[] = [
  "Ahmedabad",
  "Bangalore",
  "Baroda",
  "Bhopal",
  "Bhubaneswar",
  "Chandigarh",
  "Chennai",
  "Cochin",
  "Coimbatore",
  "Delhi",
  "Ghaziabad",
  "Goa",
  "Gurgaon",
  "Gurugram",
  "Guwahati",
  "Hyderabad",
  "Indore",
  "Jaipur",
  "Jammu and Kashmir",
  "Jamshedpur",
  "Kochi",
  "Kolkata",
  "Lucknow",
  "Ludhiana",
  "Meghalaya",
  "Mumbai",
  "Nagpur",
  "Nashik",
  "Patna",
  "Puducherry",
  "Pune",
  "Raipur",
  "Secunderabad",
  "Thane",
  "Tripura",
  "Trivandrum",
  "Uttarakhand",
  "Vijayawada",
  "Vizag",
];

export const BRANCH_ALIAS_GROUPS: readonly (readonly string[])[] = [
  ["GURGAON", "GURUGRAM"],
  ["COCHIN", "KOCHI"],
  ["BARODA", "VADODARA"],
  ["BANGALORE", "BENGALURU"],
  ["TRIVANDRUM", "THIRUVANANTHAPURAM"],
  ["PUDUCHERRY", "PONDICHERRY"],
  ["VIZAG", "VISAKHAPATNAM"],
  ["KOLKATA", "CALCUTTA"],
  ["CHENNAI", "MADRAS"],
  ["MUMBAI", "BOMBAY"],
];

const BRANCH_LOWERCASE_WORDS = new Set(["and", "of", "the", "in"]);

export function formatWarrantyBranchLabel(rawBranch: string): string {
  const cleaned = rawBranch.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && BRANCH_LOWERCASE_WORDS.has(lower)) {
        return lower;
      }
      if (/^[A-Z0-9]{2,4}$/.test(word) && !["GOA"].includes(word)) {
        return word;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function normalizeWarrantyBranch(value: string): string {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

export function expandWarrantyBranchVariants(normalizedBranch: string): string[] {
  const variants = new Set<string>([normalizedBranch]);
  for (const group of BRANCH_ALIAS_GROUPS) {
    if (group.includes(normalizedBranch)) {
      for (const alias of group) {
        variants.add(alias);
      }
    }
  }
  return [...variants];
}

export function extractBranchesFromConditions(
  rows: Array<{ branches?: string | null }>,
): Array<{ name: string; ruleCount: number }> {
  const stats = new Map<string, { displayName: string; ruleCount: number }>();

  for (const row of rows) {
    if (!row.branches?.trim()) continue;
    const seenInRow = new Set<string>();
    const parts = row.branches.split(/[,;\r\n]+/);

    for (const part of parts) {
      const key = normalizeWarrantyBranch(part);
      if (!key || seenInRow.has(key)) continue;
      seenInRow.add(key);

      const formatted = formatWarrantyBranchLabel(part);
      const existing = stats.get(key);
      if (existing) {
        existing.ruleCount += 1;
      } else {
        stats.set(key, { displayName: formatted, ruleCount: 1 });
      }
    }
  }

  return Array.from(stats.values())
    .map((entry) => ({ name: entry.displayName, ruleCount: entry.ruleCount }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

export function mergeWarrantyBranchOptions(
  dbBranches: string[],
  defaults: readonly string[] = DEFAULT_WARRANTY_BRANCHES,
): string[] {
  const merged = new Map<string, string>();

  // Prioritize DB branch casing/labels first, then fill canonical defaults without case duplicates
  for (const branch of [...dbBranches, ...defaults]) {
    const key = normalizeWarrantyBranch(branch);
    if (!key) continue;
    if (!merged.has(key)) {
      merged.set(key, formatWarrantyBranchLabel(branch));
    }
  }

  return Array.from(merged.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export function formatWarrantyBranchSummary(
  branchOperator: string | null | undefined,
  branches: string | null | undefined,
  maxPreview = 3,
): { label: string; fullTitle: string; list: string[]; isRestricted: boolean } {
  if (!branchOperator || !branches?.trim()) {
    return {
      label: "All Branches",
      fullTitle: "Applies across all branches",
      list: [],
      isRestricted: false,
    };
  }

  const deduped = new Map<string, string>();
  for (const part of branches.split(/[,;\r\n]+/)) {
    const key = normalizeWarrantyBranch(part);
    if (!key || deduped.has(key)) continue;
    deduped.set(key, formatWarrantyBranchLabel(part));
  }

  const list = Array.from(deduped.values());
  if (list.length === 0) {
    return {
      label: "All Branches",
      fullTitle: "Applies across all branches",
      list: [],
      isRestricted: false,
    };
  }

  const op = branchOperator.trim().toUpperCase();
  const preview = list.slice(0, maxPreview).join(", ");
  const extra = list.length > maxPreview ? ` (+${list.length - maxPreview})` : "";

  return {
    label: `${op}: ${preview}${extra}`,
    fullTitle: `${op}: ${list.join(", ")}`,
    list,
    isRestricted: true,
  };
}

export function parseBranchOperator(value: string): BranchOperator | null | "INVALID" {
  const normalized = value.trim().replace(/\s+/g, " ").toUpperCase();
  if (!normalized) return null;
  if (normalized === "IN" || normalized === "EQUALS" || normalized === "=") return "IN";
  if (normalized === "NOT IN" || normalized === "NOT EQUALS" || normalized === "!=") return "NOT IN";
  return "INVALID";
}

export function parseWarrantyBranches(value: string | null | undefined): string[] {
  if (!value?.trim()) return [];

  return [...new Set(
    value
      .split(",")
      .map(normalizeWarrantyBranch)
      .filter(Boolean),
  )];
}

interface ModelAliasParseResult {
  aliases: string[];
  ignoredEmptyValues: number;
  repairedLineBreaks: number;
}

/**
 * Models are comma-delimited. Some supplied Salesforce exports contain a line
 * break inside a quoted model cell. A break following `BO-`/`BI-` is a wrapped
 * model code; other breaks separate two model codes. Raw source is retained
 * unchanged in the database for auditability.
 */
function parseModelAliases(value: string): ModelAliasParseResult {
  const aliases = new Set<string>();
  let ignoredEmptyValues = 0;
  let repairedLineBreaks = 0;

  for (const commaPart of value.replace(/\r\n?/g, "\n").split(",")) {
    const lines = commaPart.split("\n");
    let pending = "";

    for (const line of lines) {
      const part = line.trim();
      if (!part) {
        if (!pending) ignoredEmptyValues += 1;
        continue;
      }

      if (!pending) {
        pending = part;
        continue;
      }

      if (pending.endsWith("-")) {
        pending += part;
        repairedLineBreaks += 1;
        continue;
      }

      const normalizedPending = normalizeWarrantyModel(pending);
      if (normalizedPending) aliases.add(normalizedPending);
      pending = part;
      repairedLineBreaks += 1;
    }

    if (pending) {
      const normalizedPending = normalizeWarrantyModel(pending);
      if (normalizedPending) aliases.add(normalizedPending);
    } else if (commaPart.trim()) {
      ignoredEmptyValues += 1;
    }
  }

  return {
    aliases: [...aliases],
    ignoredEmptyValues,
    repairedLineBreaks,
  };
}

export function getWarrantyModelAliases(value: string | null | undefined): string[] {
  return value?.trim() ? parseModelAliases(value).aliases : [];
}

export function isInstallationDateInRange(
  installationDate: Date,
  installationFrom: Date | null,
  installationTo: Date | null,
): boolean {
  // Warranty conditions are business dates, not timestamps. Manually entered
  // database records can contain a time component, which must not reject an
  // installation on the same calendar day.
  const toCalendarDay = (date: Date) => Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );

  const installationDay = toCalendarDay(installationDate);
  if (installationFrom && installationDay < toCalendarDay(installationFrom)) return false;
  if (installationTo && installationDay > toCalendarDay(installationTo)) return false;
  return true;
}

export function matchesWarrantyDate(
  installationDate: Date | string | null | undefined,
  installationDateOperator: string | null | undefined,
  installationFrom: Date | string | null | undefined,
  installationTo: Date | string | null | undefined,
): boolean {
  if (!installationDate) {
    return true;
  }

  const parseDay = (val: Date | string | null | undefined): number | null => {
    if (!val) return null;
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return null;
      // In IST / local or UTC, ensure calendar day UTC
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    const str = String(val).trim();
    // 1. Try DD-MM-YYYY anywhere in string
    const dmy = str.match(/(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})/);
    if (dmy && dmy[1] && dmy[2] && dmy[3]) {
      return Date.UTC(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
    }
    // 2. Try YYYY-MM-DD anywhere in string
    const iso = str.match(/(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})/);
    if (iso && iso[1] && iso[2] && iso[3]) {
      return Date.UTC(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
    }
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }
    return null;
  };

  const userDay = parseDay(installationDate);
  if (!userDay) return true;

  const fromDay = parseDay(installationFrom);
  const toDay = parseDay(installationTo);

  const rawOp = (installationDateOperator || "").trim().toUpperCase();

  // If no date conditions in row, applies to any date
  if (!rawOp && !fromDay && !toDay) {
    return true;
  }

  // Greater Than / More Than
  if (rawOp === "GREATER THAN" || rawOp === "MORE THAN" || rawOp === ">" || rawOp === ">=") {
    if (fromDay !== null) {
      return userDay >= fromDay;
    }
    return true;
  }

  // Between
  if (rawOp === "BETWEEN") {
    if (fromDay !== null && userDay < fromDay) return false;
    if (toDay !== null && userDay > toDay) return false;
    return true;
  }

  // Less Than
  if (rawOp === "LESS THAN" || rawOp === "<" || rawOp === "<=") {
    if (toDay !== null && userDay > toDay) return false;
    if (fromDay !== null && userDay > fromDay) return false;
    return true;
  }

  // Standard range check if bounds exist without operator
  if (fromDay !== null && userDay < fromDay) return false;
  if (toDay !== null && userDay > toDay) return false;

  return true;
}

export function matchesWarrantyBranch(
  branch: string | null | undefined,
  branchOperator: string | null | undefined,
  branches: string | null | undefined,
): boolean {
  if (!branch || !branch.trim() || branch.trim().toLowerCase() === "optional branch...") {
    return true;
  }

  const rawUserBranch = branch.trim().toUpperCase().replace(/\s+/g, " ");
  const op = (branchOperator || "").trim().toUpperCase();

  // If no branch restriction, condition applies across all branches (all India)
  if (!op || !branches || !branches.trim()) {
    return true;
  }

  const branchList = branches
    .split(/[,;\r\n]+/)
    .map((b) => b.trim().toUpperCase().replace(/\s+/g, " "))
    .filter(Boolean);

  const userVariants = expandWarrantyBranchVariants(rawUserBranch);

  const containsBranch = branchList.some((b) => {
    const condVariants = expandWarrantyBranchVariants(b);
    return userVariants.some((uVar) =>
      condVariants.some(
        (cVar) => cVar === uVar || uVar.includes(cVar) || cVar.includes(uVar),
      ),
    );
  });

  if (op === "IN" || op === "EQUALS" || op === "=") {
    return containsBranch;
  }
  if (op === "NOT IN" || op === "NOT EQUALS" || op === "!=") {
    return !containsBranch;
  }

  return true;
}

export function matchesWarrantyModel(
  searchedModel: string,
  modelOperator: string | null | undefined,
  conditionModels: string | null | undefined,
): boolean {
  if (!conditionModels || !conditionModels.trim()) {
    return false;
  }

  const rawUser = searchedModel.trim().toUpperCase();
  const strippedUser = rawUser.replace(/^(?:BO|BI)[-_]?/, "");
  const normUser = rawUser.replace(/[\s\-_]/g, "");
  const normStrippedUser = strippedUser.replace(/[\s\-_]/g, "");

  const aliases = getWarrantyModelAliases(conditionModels);

  let containsModel = false;
  for (const alias of aliases) {
    const rawAlias = alias.trim().toUpperCase();
    const strippedAlias = rawAlias.replace(/^(?:BO|BI)[-_]?/, "");
    const normAlias = rawAlias.replace(/[\s\-_]/g, "");
    const normStrippedAlias = strippedAlias.replace(/[\s\-_]/g, "");

    if (
      rawUser === rawAlias ||
      strippedUser === strippedAlias ||
      normUser === normAlias ||
      normStrippedUser === normStrippedAlias ||
      normUser === normStrippedAlias ||
      normStrippedUser === normAlias
    ) {
      containsModel = true;
      break;
    }
  }

  const op = (modelOperator || "IN").trim().toUpperCase();
  if (op === "NOT IN" || op === "NOT EQUALS" || op === "!=") {
    return !containsModel;
  }

  // IN / Equals / default
  return containsModel;
}

const REQUIRED_HEADER_CANDIDATES: Record<(typeof REQUIRED_WARRANTY_HEADERS)[number], readonly string[]> = {
  "Warranty_Term__r.WarrantyTermName": [
    "Warranty_Term__r.WarrantyTermName",
    "WarrantyTermName",
    "TermName",
    "Warranty_Term_Name",
  ],
  "Warranty_Term__r.WarrantyDuration": [
    "Warranty_Term__r.WarrantyDuration",
    "WarrantyDuration",
    "Duration",
    "Warranty_Duration",
  ],
  "Warranty_Term__r.WarrantyUnitOfTime": [
    "Warranty_Term__r.WarrantyUnitOfTime",
    "WarrantyUnitOfTime",
    "UnitOfTime",
    "Warranty_Unit_Of_Time",
  ],
};

function countUnquotedDelimiters(line: string, delimiter: string): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && ch === delimiter) {
      count += 1;
    }
  }
  return count;
}

function preprocessDelimitedSource(raw: string): { source: string; delimiter: "," | "\t" | "" } {
  let source = raw.replace(/^\uFEFF/, "");
  let explicitDelimiter: "," | "\t" | "" = "";

  // Strip Excel's optional `sep=<delimiter>` header directive when present.
  const sepMatch = source.match(/^\s*sep=([^\r\n]+)\r?\n?/i);
  if (sepMatch) {
    const rawSep = sepMatch[1] ?? "";
    if (rawSep === "," || rawSep === "\t" || rawSep === "\\t") {
      explicitDelimiter = rawSep === "," ? "," : "\t";
    }
    source = source.slice(sepMatch[0].length);
  }

  // Determine the delimiter from the header row first so comma-heavy data cells
  // (like Modals__c in an early column) cannot skew tab vs CSV detection.
  if (!explicitDelimiter) {
    const firstNonEmptyLine = source
      .split(/\r?\n/)
      .find((line) => line.trim().length > 0);
    if (firstNonEmptyLine) {
      const tabCount = countUnquotedDelimiters(firstNonEmptyLine, "\t");
      const commaCount = countUnquotedDelimiters(firstNonEmptyLine, ",");
      if (tabCount > 0 && commaCount === 0) {
        explicitDelimiter = "\t";
      } else if (commaCount > 0 && tabCount === 0) {
        explicitDelimiter = ",";
      }
    }
  }

  return { source, delimiter: explicitDelimiter };
}

function normalizeLooseHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .split(".")
    .pop()!
    .replace(/__[cr]$/i, "")
    .replace(/[\s_-]+/g, "");
}

function headerMatchesCandidate(header: string, candidate: string): boolean {
  const trimmedHeader = header.trim().toLowerCase();
  const trimmedCandidate = candidate.trim().toLowerCase();
  if (!trimmedHeader || !trimmedCandidate) return false;

  const candidateBase = trimmedCandidate.split(".").pop()!;
  const headerBase = trimmedHeader.split(".").pop()!;

  return (
    trimmedHeader === trimmedCandidate ||
    trimmedHeader === candidateBase ||
    headerBase === trimmedCandidate ||
    headerBase === candidateBase ||
    normalizeLooseHeader(trimmedHeader) === normalizeLooseHeader(trimmedCandidate)
  );
}

/**
 * Parse comma- or tab-delimited text into objects keyed strictly by header name,
 * independent of column position.
 */
export function parseDelimitedRecords(raw: string, preview?: number) {
  const { source, delimiter } = preprocessDelimitedSource(raw);
  return Papa.parse<Record<string, string>>(source, {
    header: true,
    skipEmptyLines: "greedy",
    delimiter,
    ...(preview ? { preview } : {}),
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
  });
}

export function extractWarrantyImportHeaders(raw: string): string[] {
  const parsed = parseDelimitedRecords(raw, 1);
  return parsed.meta.fields ?? [];
}

export function hasMatchingHeader(headers: readonly string[], ...candidateKeys: string[]): boolean {
  return headers.some((header) =>
    candidateKeys.some((candidate) => headerMatchesCandidate(header, candidate)),
  );
}

function validateHeaders(headers: string[]): string | null {
  const missingHeaders = REQUIRED_WARRANTY_HEADERS.filter(
    (header) => !hasMatchingHeader(headers, ...REQUIRED_HEADER_CANDIDATES[header]),
  );

  if (missingHeaders.length === 0) return null;

  return `The file is missing the following required headers: ${missingHeaders.join(", ")}.`;
}

function findRowValue(
  row: Record<string, string>,
  candidateKeys: readonly string[],
  renamedHeaders?: Record<string, string> | null,
): string {
  for (const candidate of candidateKeys) {
    const exactValue = row[candidate];
    if (exactValue !== undefined && exactValue !== null) {
      const cleaned = cleanCell(exactValue);
      if (cleaned) return cleaned;
    }
    const baseCandidate = candidate.split(".").pop()!;
    if (baseCandidate.toLowerCase() !== "id") {
      const baseValue = row[baseCandidate];
      if (baseValue !== undefined && baseValue !== null) {
        const cleaned = cleanCell(baseValue);
        if (cleaned) return cleaned;
      }
    }
  }

  const rowEntries = Object.entries(row).map(([key, rawVal]) => ({
    effectiveKey: (renamedHeaders?.[key] ?? key).trim().toLowerCase(),
    cleanedVal: cleanCell(rawVal),
  }));

  for (const candidate of candidateKeys) {
    const lowerCandidate = candidate.toLowerCase();
    const lowerBase = candidate.split(".").pop()!.toLowerCase();
    for (const entry of rowEntries) {
      if (
        (entry.effectiveKey === lowerCandidate || entry.effectiveKey === lowerBase) &&
        entry.cleanedVal
      ) {
        return entry.cleanedVal;
      }
    }
  }

  for (const candidate of candidateKeys) {
    const lowerCandidate = candidate.toLowerCase();
    const lowerBase = candidate.split(".").pop()!.toLowerCase();
    if (lowerBase === "id") continue;
    for (const entry of rowEntries) {
      const entryBase = entry.effectiveKey.split(".").pop()!;
      if ((entryBase === lowerCandidate || entryBase === lowerBase) && entry.cleanedVal) {
        return entry.cleanedVal;
      }
    }
  }

  for (const candidate of candidateKeys) {
    const looseCandidate = normalizeLooseHeader(candidate);
    if (looseCandidate === "id") continue;
    for (const entry of rowEntries) {
      if (normalizeLooseHeader(entry.effectiveKey) === looseCandidate && entry.cleanedVal) {
        return entry.cleanedVal;
      }
    }
  }

  return "";
}

export interface ParsedSubFamilyWarranty {
  sfId: string | null;
  productSubFamily: string;
  productSubFamilyOperator: string | null;
  warrantyTermId: string | null;
  warrantyTermName: string;
}

export interface SubFamilyWarrantyImportResult {
  records: ParsedSubFamilyWarranty[];
  errors: string[];
}

function collectDelimitedParseErrors(
  parsed: Papa.ParseResult<Record<string, string>>,
): string[] {
  const errors: string[] = [];
  const delimiter = parsed.meta.delimiter;

  if (delimiter !== "," && delimiter !== "\t") {
    errors.push("Use a comma-delimited CSV file or the tab-delimited text copied from Salesforce.");
  }

  for (const error of parsed.errors) {
    // Allow trailing empty optional columns to be omitted when columns are reordered.
    if (error.code === "TooFewFields") continue;
    const rowNumber = typeof error.row === "number" ? error.row + 2 : null;
    errors.push(`${rowNumber ? `Row ${rowNumber}: ` : ""}${error.message}`);
  }

  return errors;
}

export function parseSubFamilyWarrantyImport(value: unknown): SubFamilyWarrantyImportResult {
  if (typeof value !== "string" || !value.trim()) {
    return { records: [], errors: ["No CSV data provided"] };
  }

  const parsed = parseDelimitedRecords(value);
  const errors = collectDelimitedParseErrors(parsed);

  if (errors.length > 0) {
    return { records: [], errors: [...new Set(errors)].slice(0, 12) };
  }

  if (parsed.data.length === 0) {
    return { records: [], errors: ["No valid rows found in CSV for sub family"] };
  }

  const renamedHeaders = parsed.meta.renamedHeaders;
  const records: ParsedSubFamilyWarranty[] = [];

  for (const row of parsed.data) {
    if (!row) continue;
    const productSubFamily = findRowValue(
      row,
      ["Product_Sub_Family__c", "ProductSubFamily__c", "Product_Sub_Family", "ProductSubFamily"],
      renamedHeaders,
    );
    const warrantyTermName = findRowValue(
      row,
      ["Warranty_Term__r.WarrantyTermName", "WarrantyTermName", "TermName", "Warranty_Term_Name"],
      renamedHeaders,
    );
    if (!productSubFamily || !warrantyTermName) continue;

    records.push({
      sfId: findRowValue(row, ["Id", "RecordId"], renamedHeaders) || null,
      productSubFamily,
      productSubFamilyOperator:
        findRowValue(
          row,
          [
            "Product_Sub_Family_Operator__c",
            "ProductSubFamilyOperator__c",
            "Product_Sub_Family_Operator",
            "ProductSubFamilyOperator",
          ],
          renamedHeaders,
        ) || null,
      warrantyTermId:
        findRowValue(
          row,
          ["Warranty_Term__r", "WarrantyTermId", "Warranty_Term__c"],
          renamedHeaders,
        ) || null,
      warrantyTermName,
    });
  }

  if (records.length === 0) {
    return {
      records: [],
      errors: [
        "No valid mapping found. Make sure columns like Product_Sub_Family__c and Warranty_Term__r.WarrantyTermName are present.",
      ],
    };
  }

  return { records, errors: [] };
}

export function parseWarrantyImport(value: unknown): WarrantyImportParseResult {
  if (typeof value !== "string" || !value.trim()) {
    return {
      conditions: [],
      errors: ["Paste the standard warranty export or choose a CSV/TXT file."],
      warnings: [],
      summary: null,
    };
  }

  if (new TextEncoder().encode(value).byteLength > MAX_IMPORT_BYTES) {
    return {
      conditions: [],
      errors: ["The import is larger than 10 MB. Split it into a valid standard export before uploading."],
      warnings: [],
      summary: null,
    };
  }

  const parsed = parseDelimitedRecords(value);
  const errors = collectDelimitedParseErrors(parsed);
  const warnings: string[] = [];
  const delimiter = parsed.meta.delimiter;

  const headerError = validateHeaders(parsed.meta.fields ?? []);
  if (headerError) errors.push(headerError);

  if (errors.length > 0) {
    return { conditions: [], errors: [...new Set(errors)].slice(0, 12), warnings, summary: null };
  }

  const conditions: ParsedWarrantyCondition[] = [];
  const renamedHeaders = parsed.meta.renamedHeaders;
  let ignoredEmptyModelValues = 0;
  let repairedModelLineBreaks = 0;
  let clearedBranchOperatorRows = 0;
  let defaultedBranchOperatorRows = 0;

  for (let index = 0; index < parsed.data.length; index += 1) {
    const row = parsed.data[index];
    const sourceRow = index + 2;
    if (!row) continue;

    const termName = findRowValue(row, REQUIRED_HEADER_CANDIDATES["Warranty_Term__r.WarrantyTermName"], renamedHeaders);
    const durationValue = findRowValue(row, REQUIRED_HEADER_CANDIDATES["Warranty_Term__r.WarrantyDuration"], renamedHeaders);
    const unitOfTime = findRowValue(row, REQUIRED_HEADER_CANDIDATES["Warranty_Term__r.WarrantyUnitOfTime"], renamedHeaders);
    const installationDateOperatorValue = findRowValue(
      row,
      ["Installation_date_operator__c", "Installation_Date_Operator__c", "InstallationDateOperator__c", "InstallationDateOperator"],
      renamedHeaders,
    );
    const installationFromValue = findRowValue(
      row,
      ["Installation_From__c", "InstallationFrom__c", "Installation_From", "InstallationFrom"],
      renamedHeaders,
    );
    const installationToValue = findRowValue(
      row,
      ["Installation_To__c", "InstallationTo__c", "Installation_To", "InstallationTo"],
      renamedHeaders,
    );
    const branchOperatorValue = findRowValue(
      row,
      ["Branch_Operator__c", "BranchOperator__c", "Branch_Operator", "BranchOperator"],
      renamedHeaders,
    );
    const branchesValue = findRowValue(
      row,
      ["Branch__c", "Branches__c", "Branch", "Branches", "Branch_Name__c", "BranchName", "Branch_Name"],
      renamedHeaders,
    );
    const modelOperatorValue = findRowValue(
      row,
      ["Model_Operator__c", "ModelOperator__c", "Model_Operator", "ModelOperator"],
      renamedHeaders,
    );
    const modelsValue = findRowValue(
      row,
      ["Modals__c", "Models__c", "Modals", "Models", "Model_Numbers__c", "ModelNumbers"],
      renamedHeaders,
    );
    if (!termName) {
      errors.push(`Row ${sourceRow}: WarrantyTermName is required.`);
    }
    if (!/^\d+(?:\.0+)?$/.test(durationValue) || Number.parseInt(durationValue, 10) <= 0) {
      errors.push(`Row ${sourceRow}: WarrantyDuration must be a positive whole number.`);
    }
    if (!unitOfTime) {
      errors.push(`Row ${sourceRow}: WarrantyUnitOfTime is required.`);
    }

    const installationFrom = installationFromValue ? parseImportDate(installationFromValue) : null;
    const installationTo = installationToValue ? parseImportDate(installationToValue) : null;
    if (installationFromValue && !installationFrom) {
      errors.push(`Row ${sourceRow}: Installation_From__c must use yyyy-mm-dd or yyyy/mm/dd.`);
    }
    if (installationToValue && !installationTo) {
      errors.push(`Row ${sourceRow}: Installation_To__c must use yyyy-mm-dd or yyyy/mm/dd.`);
    }
    if (installationFrom && installationTo && installationFrom.date > installationTo.date) {
      errors.push(`Row ${sourceRow}: Installation_From__c cannot be after Installation_To__c.`);
    }

    const parsedBranchOperator = parseBranchOperator(branchOperatorValue);
    const branchValues = parseWarrantyBranches(branchesValue);
    let effectiveBranchOperator: BranchOperator | null = null;
    let effectiveBranches: string | null = branchesValue || null;

    if (branchValues.length === 0) {
      // A row with Branch_Operator__c set and an empty Branch__c has no branch
      // restriction; normalize to All Branches rather than aborting the upload.
      if (parsedBranchOperator !== null) {
        clearedBranchOperatorRows += 1;
      }
      effectiveBranchOperator = null;
      effectiveBranches = null;
    } else if (parsedBranchOperator === "INVALID") {
      errors.push(`Row ${sourceRow}: Branch_Operator__c must be IN or NOT IN.`);
    } else if (!parsedBranchOperator) {
      effectiveBranchOperator = "IN";
      defaultedBranchOperatorRows += 1;
    } else {
      effectiveBranchOperator = parsedBranchOperator;
    }

    const modelAliases = parseModelAliases(modelsValue);
    ignoredEmptyModelValues += modelAliases.ignoredEmptyValues;
    repairedModelLineBreaks += modelAliases.repairedLineBreaks;
    if (modelsValue && modelAliases.aliases.length === 0) {
      errors.push(`Row ${sourceRow}: Modals__c does not contain a usable model number.`);
    }

    if (errors.length > 0) continue;

    conditions.push({
      sourceRow,
      termName,
      duration: Number.parseInt(durationValue, 10),
      unitOfTime,
      installationDateOperator: installationDateOperatorValue || null,
      installationFrom: installationFrom?.date ?? null,
      installationTo: installationTo?.date ?? null,
      branchOperator: effectiveBranchOperator,
      branches: effectiveBranches,
      modelOperator: modelOperatorValue || null,
      models: modelsValue || null,
      modelAliases: modelAliases.aliases,
    });
  }

  if (errors.length > 0) {
    return { conditions: [], errors: [...new Set(errors)].slice(0, 12), warnings, summary: null };
  }

  if (conditions.length === 0) {
    return {
      conditions: [],
      errors: ["No warranty rows were found in the standard export."],
      warnings,
      summary: null,
    };
  }

  if (ignoredEmptyModelValues > 0) {
    warnings.push(`${ignoredEmptyModelValues} empty model-list value(s) were ignored (for example, trailing commas).`);
  }
  if (repairedModelLineBreaks > 0) {
    warnings.push(`${repairedModelLineBreaks} embedded model-list line break(s) were normalized without changing the raw source data.`);
  }
  if (clearedBranchOperatorRows > 0) {
    warnings.push(`${clearedBranchOperatorRows} row(s) had Branch_Operator__c set with empty Branch__c and were treated as All Branches.`);
  }
  if (defaultedBranchOperatorRows > 0) {
    warnings.push(`${defaultedBranchOperatorRows} row(s) had Branch__c set without Branch_Operator__c and defaulted to IN.`);
  }

  const modelAliases = conditions.reduce((total, condition) => total + condition.modelAliases.length, 0);
  return {
    conditions,
    errors: [],
    warnings,
    summary: {
      rows: conditions.length,
      modelAliases,
      unrestrictedModelRules: conditions.filter((condition) => condition.modelAliases.length === 0).length,
      dateRestrictedRules: conditions.filter(
        (condition) => condition.installationFrom !== null || condition.installationTo !== null,
      ).length,
      delimiter: delimiter === "," ? "CSV" : "tab-separated",
    },
  };
}
