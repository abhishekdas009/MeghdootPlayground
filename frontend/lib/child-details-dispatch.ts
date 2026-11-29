/**
 * Formatting helpers for Child-to-Parent Asset update Emails and Feed Posts.
 */

export type ChildDetailsDispatchStyle = "tabular" | "numbered" | "bullets";

export interface ChildDetailsDispatchRecord {
  componentId: string;
  assetId: string;
  accountId: string;
}

export const CHILD_DETAILS_EMAIL_SUBJECT = "Confirmation of Child to Parent Asset Update";

const STATUS_LABEL = "Updated (Child -> Asset)";
const CLOSING_LINE =
  "Please verify the updated records in Salesforce and let us know if any further assistance is needed.";

interface TableColumnSpec {
  header: string;
  mono: boolean;
  value: (record: ChildDetailsDispatchRecord) => string;
}

/** Strips surrounding TSV quotes and trims whitespace from a parsed cell. */
export function cleanChildDetailsCell(value: string): string {
  return value.replace(/^"|"$/g, "").trim();
}

/** Resolves dispatch rows from parsed Step 3 TSV records or Step 1 Component IDs. */
export function resolveChildDetailsDispatchRecords(
  tsvRecords: ChildDetailsDispatchRecord[],
  step1ComponentIds: string[]
): ChildDetailsDispatchRecord[] {
  if (tsvRecords.length > 0) return tsvRecords;

  const uniqueIds = Array.from(
    new Set(step1ComponentIds.map((id) => id.trim()).filter(Boolean))
  );
  return uniqueIds.map((componentId) => ({
    componentId,
    assetId: "",
    accountId: "",
  }));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRecordSentence(
  record: ChildDetailsDispatchRecord,
  withBoldHtml: boolean
): string {
  const wrap = (val: string) => (withBoldHtml ? `<b>${escapeHtml(val)}</b>` : val);

  if (record.assetId && record.accountId) {
    return record.componentId
      ? `Component ID ${wrap(record.componentId)} (Asset ID: ${wrap(record.assetId)}) has been updated from Child to Parent Asset under Account ID ${wrap(record.accountId)}.`
      : `Asset ID ${wrap(record.assetId)} has been updated from Child to Parent Asset under Account ID ${wrap(record.accountId)}.`;
  }

  if (record.assetId) {
    return record.componentId
      ? `Component ID ${wrap(record.componentId)} (Asset ID: ${wrap(record.assetId)}) has been updated from Child to Parent Asset.`
      : `Asset ID ${wrap(record.assetId)} has been updated from Child to Parent Asset.`;
  }

  return `Component ID ${wrap(record.componentId)} has been updated from Child to Parent Asset.`;
}

function getChildDetailsTableColumns(
  records: ChildDetailsDispatchRecord[]
): TableColumnSpec[] {
  const hasAssetIds = records.some((r) => Boolean(r.assetId));
  const hasComponentIds = records.some((r) => Boolean(r.componentId));
  const hasAccountIds = records.some((r) => Boolean(r.accountId));

  const cols: TableColumnSpec[] = [];
  if (hasComponentIds || !hasAssetIds) {
    cols.push({
      header: "Component ID",
      mono: true,
      value: (r) => r.componentId || "—",
    });
  }
  if (hasAssetIds) {
    cols.push({
      header: "Asset ID",
      mono: true,
      value: (r) => r.assetId || "—",
    });
  }
  if (hasAccountIds) {
    cols.push({
      header: "Account ID",
      mono: true,
      value: (r) => r.accountId || "—",
    });
  }
  cols.push({
    header: "Status",
    mono: false,
    value: () => STATUS_LABEL,
  });

  return cols;
}

function buildChildDetailsAsciiTable(
  records: ChildDetailsDispatchRecord[]
): string {
  if (records.length === 0) return "";
  const cols = getChildDetailsTableColumns(records);
  const widths = cols.map((col) =>
    Math.max(col.header.length, ...records.map((r) => col.value(r).length))
  );

  const pad = (str: string, width: number) =>
    str + " ".repeat(Math.max(0, width - str.length));

  const border = `+${widths.map((w) => "-".repeat(w + 2)).join("+")}+`;
  const header = `| ${cols.map((col, idx) => pad(col.header, widths[idx] ?? 0)).join(" | ")} |`;
  const rows = records.map(
    (r) =>
      `| ${cols.map((col, idx) => pad(col.value(r), widths[idx] ?? 0)).join(" | ")} |`
  );

  return [border, header, border, ...rows, border].join("\n");
}

function buildChildDetailsHtmlTable(
  records: ChildDetailsDispatchRecord[]
): string {
  if (records.length === 0) return "";
  const cols = getChildDetailsTableColumns(records);

  const headerCells = cols
    .map(
      (col) =>
        `<th style="border: 1px solid #444; padding: 8px 12px; text-align: left; font-weight: bold;">${escapeHtml(col.header)}</th>`
    )
    .join("");

  const bodyRows = records
    .map((record) => {
      const cells = cols
        .map((col) => {
          const fontStyle = col.mono ? "font-family: monospace, sans-serif;" : "font-weight: bold;";
          return `<td style="border: 1px solid #444; padding: 6px 12px; vertical-align: top; ${fontStyle}">${escapeHtml(col.value(record))}</td>`;
        })
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `<table style="border-collapse: collapse; width: 100%; border: 1px solid #444; font-family: Calibri, Arial, sans-serif; font-size: 13px; margin: 12px 0;"><thead><tr style="background-color: #f2f2f2;">${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

/** Builds plain-text email notification for Child-to-Parent updates. */
export function buildChildDetailsEmailText(
  records: ChildDetailsDispatchRecord[],
  style: ChildDetailsDispatchStyle
): string {
  if (records.length === 0) return "";

  const noun = records.length === 1 ? "record" : "records";
  const lines: string[] = [
    "Hi Team,",
    "",
    `Please find below the child-to-parent asset update details (${records.length} ${noun}):`,
    "",
  ];

  if (style === "tabular") {
    lines.push(buildChildDetailsAsciiTable(records));
  } else if (style === "numbered") {
    lines.push("1. Child to Parent Asset Updated");
    lines.push("");
    records.forEach((record, idx) => {
      lines.push(`${idx + 1}. ${formatRecordSentence(record, false)}`);
    });
  } else {
    lines.push("• Child to Parent Asset Updated:");
    records.forEach((record) => {
      lines.push(`  - ${formatRecordSentence(record, false)}`);
    });
  }

  lines.push("");
  lines.push(CLOSING_LINE);
  return lines.join("\n");
}

/** Builds rich HTML email content for clipboard pasting into mail clients. */
export function buildChildDetailsEmailHtml(
  records: ChildDetailsDispatchRecord[],
  style: ChildDetailsDispatchStyle
): string {
  if (records.length === 0) return "";

  const noun = records.length === 1 ? "record" : "records";
  const parts: string[] = [
    "<p>Hi Team,</p>",
    `<p>Please find below the child-to-parent asset update details (${records.length} ${noun}):</p>`,
  ];

  if (style === "tabular") {
    parts.push(buildChildDetailsHtmlTable(records));
  } else if (style === "numbered") {
    parts.push("<p><b>1. Child to Parent Asset Updated</b></p>");
    parts.push(
      `<ol style="margin: 8px 0; padding-left: 20px;">${records
        .map((r) => `<li>${formatRecordSentence(r, true)}</li>`)
        .join("")}</ol>`
    );
  } else {
    parts.push("<p><b>• Child to Parent Asset Updated</b></p>");
    parts.push(
      `<ul style="margin: 8px 0; padding-left: 20px;">${records
        .map((r) => `<li>${formatRecordSentence(r, true)}</li>`)
        .join("")}</ul>`
    );
  }

  parts.push(`<p>${CLOSING_LINE}</p>`);
  return parts.join("");
}

/** Builds concise Chatter / Case-comment feed post for Child-to-Parent updates. */
export function buildChildDetailsPostText(
  records: ChildDetailsDispatchRecord[],
  style: ChildDetailsDispatchStyle
): string {
  if (records.length === 0) return "";

  const lines: string[] = [
    "Hi Team,",
    "",
    "Child to Parent Asset Update Completed:",
  ];

  records.forEach((record, idx) => {
    const idParts: string[] = [];
    if (record.componentId) idParts.push(`Component ID ${record.componentId}`);
    if (record.assetId) idParts.push(`Asset ID ${record.assetId}`);
    if (record.accountId) idParts.push(`Account ID ${record.accountId}`);
    const prefix = style === "numbered" ? `${idx + 1}.` : "-";
    lines.push(`${prefix} ${idParts.join(" | ")} — ${STATUS_LABEL}`);
  });

  lines.push("");
  lines.push("Please consider the child-to-parent asset update activity completed.");
  return lines.join("\n");
}
