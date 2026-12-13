export const SALESFORCE_ID_REGEX = /^[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/;
export const CASE_ID_REGEX = /(?:^|[^\p{L}\p{N}])(500[A-Za-z0-9]{12}(?:[A-Za-z0-9]{3})?)(?![\p{L}\p{N}])/gu;
export const SALESFORCE_TICKET_REGEX = /(?:^|[^A-Za-z0-9])([BISXCAD]\d{8,})(?![A-Za-z0-9])/gi;
export const CID_REGEX = /CID-?\d+/i;
export const ONE_SERIES_SAP_CUSTOMER_ID_REGEX = /^1\d{5,}$/;

// Spreadsheet and chat pastes can contain non-breaking or zero-width spaces.
// Treat them like ordinary whitespace when reading Asset Transfer identifiers.
const ASSET_TRANSFER_ZERO_WIDTH_CHARS = /[\u180E\u200B-\u200D\u2060\uFEFF]+/g;
const ASSET_TRANSFER_IDENTIFIER_WHITESPACE = /[\s\u180E\u200B-\u200D\u2060\uFEFF]+/g;
const ASSET_TRANSFER_IDENTIFIER_SEPARATOR = "[\\s\\u180E\\u200B-\\u200D\\u2060\\uFEFF]*";
const ASSET_TRANSFER_CID_REGEX = new RegExp(
  `C${ASSET_TRANSFER_IDENTIFIER_SEPARATOR}I${ASSET_TRANSFER_IDENTIFIER_SEPARATOR}D${ASSET_TRANSFER_IDENTIFIER_SEPARATOR}-?${ASSET_TRANSFER_IDENTIFIER_SEPARATOR}\\d(?:${ASSET_TRANSFER_IDENTIFIER_SEPARATOR}\\d)*`,
  "i"
);
const ASSET_TRANSFER_ONE_SERIES_REGEX = /(?:[\s,;:|]+["']?)(1\d{5,})(?=$|[\s,;:|"'\t\]])/;

export interface ComponentIdParseResult {
  totalCount: number;
  componentIds: string[];
  duplicateCount: number;
  ignoredCount: number;
}

export interface ParsedSOQLResult {
  headers: string[];
  rows: Array<Record<string, string>>;
}

export interface AssetTransferPair {
  componentId: string;
  newCid: string;
}

export interface ProductRecordProcessResult {
  output: string;
  skippedCount: number;
}

export const CHILD_DETAILS_COMPONENT_ID_HEADERS = [
  "component_id__c",
  "componentid__c",
  "component_id",
  "componentid",
] as const;

export const CHILD_DETAILS_PARENT_ACCOUNT_ID_HEADERS = [
  "parent.accountid",
  "parentaccountid",
  "parent_accountid",
  "parent.account.id",
] as const;

export const COMPONENT_INPUT_HEADERS = new Set([
  "component",
  "componentid",
  "component_id",
  "componentid__c",
  "component_id__c",
  "id",
]);

export function cleanHeader(value?: string | null): string {
  return String(value ?? "")
    .replace(/["\[\]]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, "");
}

export function cleanValue(value?: string | null): string {
  return String(value ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/[\u00A0\u200B\u200C\u200D]/g, " ")
    .replace(/^["']+|["']+$/g, "")
    .replace(/["\[\]]/g, "")
    .trim();
}

export function cleanSalesforceId(id?: string | null): string {
  return String(id ?? "")
    .replace(/['"\s\u00A0\u200B\uFEFF[\]]+/g, "")
    .trim();
}

export function getRowValue(row: Record<string, string>, headers: readonly string[]): string {
  for (const header of headers) {
    const value = row[header]?.trim();
    if (value) return value;
  }
  return "";
}

export function hasAnyHeader(headers: string[], candidates: readonly string[]): boolean {
  return candidates.some((candidate) => headers.includes(candidate));
}

export function getSalesforceRecordKey(value: string): string {
  return value.slice(0, 15).toLowerCase();
}

export function quoteCSVCell(value: string): string {
  return '"' + value.replace(/"/g, '""') + '"';
}

export function buildCSVRow(values: string[]): string {
  return values.map(quoteCSVCell).join(",");
}

export function buildTSVRow(values: string[]): string {
  return values.map(quoteCSVCell).join("\t");
}

export function parseCSVLine(line: string): string[] {
  const cleanLine = line
    .replace(/^\uFEFF/, "")
    .replace(/[\u00A0\u200B\u200C\u200D]/g, " ")
    .trim();

  if (!cleanLine) return [];

  // 1. Tab separated (TSV, Excel copy)
  if (cleanLine.includes("\t")) {
    return cleanLine.split("\t").map(cleanValue);
  }

  // 2. Space-separated tokens / Workbench table (e.g. "_" "Id" or _ "Id" or "[WorkOrder]" "0WO...")
  if (/"\s+"/.test(cleanLine) || /^"[^"]+"\s+/.test(cleanLine) || /\s{2,}/.test(cleanLine)) {
    const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
    const tokens: string[] = [];
    let match = regex.exec(cleanLine);
    while (match) {
      const g1 = match[1];
      const g2 = match[2];
      const g3 = match[3];
      const val = (g1 !== undefined ? g1 : g2 !== undefined ? g2 : (g3 ?? "")).trim();
      tokens.push(val);
      match = regex.exec(cleanLine);
    }
    if (tokens.length > 1) {
      return tokens;
    }
  }

  // 3. Pipe-separated
  if (cleanLine.includes("|")) {
    return cleanLine.split("|").map(cleanValue);
  }

  // 4. Comma-separated (CSV with quoted fields)
  if (cleanLine.includes(",")) {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    let i = 0;

    while (i < cleanLine.length) {
      const char = cleanLine[i];
      const nextChar = cleanLine[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          current += '"';
          i += 2;
        } else {
          inQuotes = !inQuotes;
          i += 1;
        }
      } else if (char === "," && !inQuotes) {
        values.push(cleanValue(current));
        current = "";
        i += 1;
      } else {
        current += char;
        i += 1;
      }
    }

    values.push(cleanValue(current));
    return values;
  }

  // 5. Multi-space separated / whitespace fallback
  if (/\s{2,}/.test(cleanLine)) {
    return cleanLine.split(/\s{2,}/).map(cleanValue);
  }

  return cleanLine.split(/\s+/).map(cleanValue);
}

export function parseCaseIds(input: string): string[] {
  if (!input.trim()) return [];
  const seen = new Set<string>();
  const caseIds: string[] = [];

  for (const match of input.matchAll(CASE_ID_REGEX)) {
    const caseId = match[1];
    const recordKey = caseId?.slice(0, 15);
    if (!caseId || !recordKey || seen.has(recordKey)) continue;
    seen.add(recordKey);
    caseIds.push(caseId);
  }

  return caseIds;
}

export function isOneSeriesSapCustomerId(value: string): boolean {
  return ONE_SERIES_SAP_CUSTOMER_ID_REGEX.test(value.trim());
}

export function hasOneSeriesSapCustomerId(pairs: readonly AssetTransferPair[]): boolean {
  return pairs.some((pair) => isOneSeriesSapCustomerId(pair.newCid));
}

function cleanAssetTransferComponentId(rawPrefix: string): string {
  return rawPrefix
    .replace(ASSET_TRANSFER_IDENTIFIER_WHITESPACE, "")
    .replace(/^[,;:"'|\[\]\-]+|[,;:"'|\[\]\-]+$/g, "");
}

export function parseAssetTransferPairs(input: string): AssetTransferPair[] {
  if (!input.trim()) return [];
  const lines = input.split(/[\r\n]+/).filter((line) => line.trim());
  const pairs: AssetTransferPair[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const lower = trimmed.toLowerCase();

    if (
      lower.includes("component") &&
      (lower.includes("new cid") || lower.includes("cid") || lower.includes("customer") || lower.includes("sap"))
    ) {
      continue;
    }

    const cidMatch = trimmed.match(ASSET_TRANSFER_CID_REGEX);
    if (cidMatch && cidMatch.index !== undefined) {
      const componentId = cleanAssetTransferComponentId(trimmed.slice(0, cidMatch.index));
      const newCid = cidMatch[0].replace(ASSET_TRANSFER_IDENTIFIER_WHITESPACE, "");

      if (componentId && /^CID-?\d+$/i.test(newCid)) {
        pairs.push({ componentId, newCid });
      }
      continue;
    }

    const normalizedLine = trimmed.replace(ASSET_TRANSFER_ZERO_WIDTH_CHARS, "");
    const oneSeriesMatch = normalizedLine.match(ASSET_TRANSFER_ONE_SERIES_REGEX);
    if (!oneSeriesMatch || oneSeriesMatch.index === undefined || !oneSeriesMatch[1]) continue;

    const componentId = cleanAssetTransferComponentId(normalizedLine.slice(0, oneSeriesMatch.index));
    const newCid = oneSeriesMatch[1];

    if (componentId && ONE_SERIES_SAP_CUSTOMER_ID_REGEX.test(newCid)) {
      pairs.push({ componentId, newCid });
    }
  }

  return pairs;
}

export function parseSOQLResultWithHeaders(input: string): ParsedSOQLResult {
  if (!input.trim()) return { headers: [], rows: [] };

  const lines = input.split(/[\r\n]+/).filter((line) => line.trim());
  const rows: Array<Record<string, string>> = [];
  let headers: string[] = [];
  const detectedHeaders = new Set<string>();

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const values = parseCSVLine(trimmed);
    if (values.length === 0) continue;

    const lowerValues = values.map((v) => cleanHeader(v));
    const firstVal = cleanValue(values[0] ?? "").toLowerCase();
    const isRecordPrefix =
      firstVal === "asset" ||
      firstVal === "account" ||
      firstVal === "case" ||
      firstVal === "contact" ||
      firstVal === "workorder";
    const hasSalesforceId = values.some((v) => SALESFORCE_ID_REGEX.test(cleanSalesforceId(v)));

    const isHeaderLine =
      !hasSalesforceId &&
      !isRecordPrefix &&
      lowerValues.some(
        (v) =>
          v === "id" ||
          v.endsWith(".id") ||
          v === "workorderid" ||
          v.includes("ticket") ||
          v.includes("casenumber") ||
          v === "_" ||
          (headers.length === 0 && v === "component") ||
          v === "component_id__c" ||
          v.includes("status")
      );

    if (isHeaderLine) {
      headers = lowerValues;
      headers.forEach((header) => {
        if (header) detectedHeaders.add(header);
      });
      continue;
    }

    if (headers.length === 0) {
      headers = values.map((_, i) => `col_${i}`);
    }

    // Workbench multi-space split can collapse an empty relationship cell right before Record_Type__c.
    if (
      headers.length > values.length &&
      headers.includes("account") &&
      headers.includes("account.customer_id__c") &&
      headers.includes("record_type__c")
    ) {
      const acctIdx = headers.indexOf("account");
      const recTypeIdx = headers.indexOf("record_type__c");
      if (
        acctIdx !== -1 &&
        recTypeIdx !== -1 &&
        values[acctIdx] === "" &&
        (values[acctIdx + 1] === "Component" || values[acctIdx + 1] === "Asset")
      ) {
        values.splice(acctIdx + 1, 0, "");
      }
    }

    const row: Record<string, string> = {};
    for (let index = 0; index < values.length; index += 1) {
      const rawValue = values[index];
      const header = headers[index] || `col_${index}`;
      if (rawValue !== undefined && header) {
        row[header] = cleanValue(rawValue);
      }
    }

    rows.push(row);
  }

  return { headers: [...detectedHeaders], rows };
}

export function parseSOQLResult(input: string): Array<Record<string, string>> {
  return parseSOQLResultWithHeaders(input).rows;
}

export function parseComponentIds(input: string): ComponentIdParseResult {
  if (!input.trim()) {
    return { totalCount: 0, componentIds: [], duplicateCount: 0, ignoredCount: 0 };
  }

  const seen = new Set<string>();
  const componentIds: string[] = [];
  let totalCount = 0;
  let duplicateCount = 0;
  let ignoredCount = 0;

  const values = input
    .replace(/^\uFEFF/, "")
    .split(/[\r\n,\t;]+/)
    .flatMap((part) => part.trim().split(/\s+/));

  for (const rawValue of values) {
    const componentId = cleanValue(rawValue).replace(/^'+|'+$/g, "").trim();
    const normalizedHeader = cleanHeader(componentId);
    if (!componentId || COMPONENT_INPUT_HEADERS.has(normalizedHeader)) continue;
    totalCount += 1;

    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/.test(componentId)) {
      ignoredCount += 1;
      continue;
    }

    const componentKey = componentId.toLowerCase();
    if (seen.has(componentKey)) {
      duplicateCount += 1;
      continue;
    }

    seen.add(componentKey);
    componentIds.push(componentId);
  }

  return { totalCount, componentIds, duplicateCount, ignoredCount };
}

export function parseAssetResult(input: string): Record<string, Record<string, string>> {
  const rows = parseSOQLResult(input);
  const result: Record<string, Record<string, string>> = {};
  for (const row of rows) {
    const componentId = row.component_id__c || row.componentid__c || row.component_id;
    if (componentId) result[componentId] = row;
  }
  return result;
}

export function parseAccountResult(input: string): Record<string, string> {
  const rows = parseSOQLResult(input);
  const result: Record<string, string> = {};
  for (const row of rows) {
    const cid = row.customer_id__c || row.customerid__c || row.customer_id;
    const id = row.id;
    if (cid && id) result[cid] = id;
  }
  return result;
}

export function parseProductRecordResults(input: string): ProductRecordProcessResult {
  if (!input.trim()) return { output: "", skippedCount: 0 };

  const rows = parseSOQLResult(input);
  let skippedCount = 0;
  let output = `"Id"\t"RecordType.Id"\n`;
  let hasValid = false;

  for (const row of rows) {
    const recordTypeName = (
      row["recordtype.name"] ||
      row["product2.recordtype.name"] ||
      row["recordtype"] ||
      ""
    )
      .trim()
      .toLowerCase();
    const familyName = (
      row["product_family__r.name"] ||
      row["product2.product_family__r.name"] ||
      row["product_family__c"] ||
      ""
    ).trim();
    const subFamilyName = (
      row["product_sub_family__r.name"] ||
      row["product2.product_sub_family__r.name"] ||
      row["product_sub_family__c"] ||
      ""
    ).trim();
    const id = row["id"] || "";

    if (!id) continue;
    if (recordTypeName === "product" || !familyName || !subFamilyName) {
      skippedCount++;
      continue;
    }

    output += `"${id}"\t"012Ny0000003SwJIAU"\n`;
    hasValid = true;
  }

  return { output: hasValid ? output.trim() : "", skippedCount };
}
