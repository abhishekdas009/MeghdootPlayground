import { BLUE_STAR_LOGO_BASE64 } from "./branding";

/**
 * Standard corporate email header greeting.
 * Clean, standard paragraph spacing matching Outlook / Aptos default.
 */
export function renderEmailHeader(greetingText: string = "Dear Team,"): string {
  return `<p style="margin: 0 0 10px 0; font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; font-weight: bold; color: inherit;">${greetingText}</p>`;
}

/**
 * Render an ASCII / Unicode rectangle box for plain text emails and notifications.
 * Auto-wraps subtitle and fits comma-separated tickets in an aligned box.
 */
export function renderAsciiBox(
  title: string,
  subtitle?: string,
  items: string[] = [],
  targetWidth: number = 72
): string {
  const contentLines: string[] = [];
  if (title) contentLines.push(title);

  const maxLine = targetWidth - 6;

  if (subtitle) {
    const words = subtitle.split(" ");
    let currentLine = "";
    for (const w of words) {
      if (!currentLine) {
        currentLine = w;
      } else if (currentLine.length + 1 + w.length <= maxLine) {
        currentLine += " " + w;
      } else {
        contentLines.push(currentLine);
        currentLine = w;
      }
    }
    if (currentLine) contentLines.push(currentLine);
  }

  // Strip bullets and format tickets as comma-separated inside the rectangle
  const cleanItems = items
    .map((it) => it.replace(/^\s*[•\-\*]\s*/, "").trim())
    .filter(Boolean);

  if (cleanItems.length > 0) {
    if (title || subtitle) {
      contentLines.push("");
    }

    const joinedText = cleanItems.join(", ");
    const words = joinedText.split(" ");
    let currentLine = "";
    for (const w of words) {
      if (!currentLine) {
        currentLine = w;
      } else if (currentLine.length + 1 + w.length <= maxLine) {
        currentLine += " " + w;
      } else {
        contentLines.push(currentLine);
        currentLine = w;
      }
    }
    if (currentLine) contentLines.push(currentLine);

    if (cleanItems.length > 20) {
      contentLines.push("");
      contentLines.push(
        `[Note: High volume (${cleanItems.length} tickets > 20) - Full breakdown attached in Excluded Insights Sheet]`
      );
    }
  }

  const maxContentLen = contentLines.reduce((max, line) => Math.max(max, line.length), 0);
  const boxWidth = Math.max(targetWidth, maxContentLen + 4);

  const top = "┌" + "─".repeat(boxWidth - 2) + "┐";
  const bottom = "└" + "─".repeat(boxWidth - 2) + "┘";
  const middle = contentLines.map((line) => {
    const pad = " ".repeat(Math.max(0, boxWidth - 4 - line.length));
    return `│ ${line}${pad} │`;
  });

  return [top, ...middle, bottom].join("\n");
}

export interface MailTableColumn<T> {
  header: string;
  align?: "left" | "right" | "center";
  mono?: boolean;
  bold?: boolean;
  padLeft?: number;
  value: (item: T, index: number) => string;
}

function escapeMailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Render a clean, neutral HTML table matching Outlook light/dark mode
 * (bordered slate grid with `#f1f5f9` header and inherited body text/background).
 */
export function renderMailDataTable<T>(
  items: T[],
  columns: MailTableColumn<T>[],
  options: { maxWidth?: number; cellPadding?: string; fontSize?: string; includeIndex?: boolean } = {}
): string {
  if (items.length === 0) return "";
  const {
    maxWidth = 650,
    cellPadding = "4px 8px",
    fontSize = "12px",
    includeIndex = true,
  } = options;

  const allColumns: MailTableColumn<T>[] = includeIndex
    ? [{ header: "#", align: "left", value: (_item, idx) => String(idx + 1) }, ...columns]
    : columns;

  const headerCells = allColumns
    .map(
      (col) =>
        `<th style="padding: ${cellPadding}; border: 1px solid #cbd5e1;${col.align ? ` text-align: ${col.align};` : ""}">${escapeMailHtml(col.header)}</th>`
    )
    .join("");

  const bodyRows = items
    .map((item, idx) => {
      const cells = allColumns
        .map((col) => {
          const styles = [
            `padding: ${cellPadding}`,
            "border: 1px solid #cbd5e1",
            col.padLeft ? `padding-left: ${col.padLeft}px` : "",
            col.align ? `text-align: ${col.align}` : "",
            col.mono ? "font-family: Consolas, monospace" : "",
            col.bold ? "font-weight: bold" : "",
          ]
            .filter(Boolean)
            .join("; ");
          return `<td style="${styles};">${escapeMailHtml(col.value(item, idx))}</td>`;
        })
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `<table style="border-collapse: collapse; width: 100%; max-width: ${maxWidth}px; font-size: ${fontSize}; margin-top: 4px; border: 1px solid #cbd5e1;"><thead><tr style="background-color: #f1f5f9; text-align: left;">${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

function renderMarkdownDataTable<T>(
  items: T[],
  columns: MailTableColumn<T>[],
  includeIndex: boolean = true
): string {
  if (items.length === 0) return "";
  const allColumns: MailTableColumn<T>[] = includeIndex
    ? [{ header: "#", align: "left", value: (_item, idx) => String(idx + 1) }, ...columns]
    : columns;

  const headerLine = `| ${allColumns.map((c) => c.header).join(" | ")} |`;
  const sepLine = `|${allColumns.map((c) => (c.align === "right" ? "---:" : "---")).join("|")}|`;
  const dataLines = items.map(
    (item, idx) => `| ${allColumns.map((c) => c.value(item, idx)).join(" | ")} |`
  );
  return [headerLine, sepLine, ...dataLines].join("\n");
}

interface SummaryCountRow {
  label: string;
  count: number;
  indent?: boolean;
  boldLabel?: boolean;
  boldCount?: boolean;
}

function renderSummaryCountTables(rows: SummaryCountRow[], totalRow: { label: string; count: number }): {
  mailTextTable: string;
  mailHtmlTable: string;
} {
  const mdLines = rows.map((r) => `| ${r.indent ? `• ${r.label}` : r.label} | ${r.count} |`);
  mdLines.push(`| ${totalRow.label} | ${totalRow.count} |`);
  const mailTextTable = `| Ticket Category / Status | Ticket Count |\n|---|---:|\n${mdLines.join("\n")}`;

  const htmlRows = rows.map((r) => {
    const labelStyle = [
      "padding: 6px 12px",
      "border: 1px solid #cbd5e1",
      r.indent ? "padding-left: 20px" : "",
      r.boldLabel ? "font-weight: 600" : "",
    ]
      .filter(Boolean)
      .join("; ");
    const countStyle = [
      "padding: 6px 12px",
      "border: 1px solid #cbd5e1",
      "text-align: right",
      r.boldCount !== false ? "font-weight: bold" : "",
    ]
      .filter(Boolean)
      .join("; ");
    const labelText = r.indent ? `• ${r.label}` : r.label;
    return `<tr><td style="${labelStyle};">${escapeMailHtml(labelText)}</td><td style="${countStyle};">${r.count}</td></tr>`;
  });

  htmlRows.push(
    `<tr style="font-weight: bold;"><td style="padding: 7px 12px; border: 1px solid #cbd5e1;">${escapeMailHtml(totalRow.label)}</td><td style="padding: 7px 12px; border: 1px solid #cbd5e1; text-align: right; font-weight: bold;">${totalRow.count}</td></tr>`
  );

  const mailHtmlTable = `<table style="border-collapse: collapse; width: 100%; max-width: 650px; font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; border: 1px solid #cbd5e1;">
    <thead>
      <tr style="background-color: #f1f5f9; text-align: left;">
        <th style="padding: 6px 12px; border: 1px solid #cbd5e1;">Ticket Category / Status</th>
        <th style="padding: 6px 12px; border: 1px solid #cbd5e1; text-align: right;">Ticket Count</th>
      </tr>
    </thead>
    <tbody>
      ${htmlRows.join("\n      ")}
    </tbody>
  </table>`;

  return { mailTextTable, mailHtmlTable };
}

interface MailSectionItem {
  title: string;
  subtitle?: string;
  mailTextBody: string;
  mailHtmlBody: string;
  postTextBody: string;
  postHtmlBody: string;
}

function buildTicketListSection(options: {
  title: string;
  subtitle?: string;
  tickets: string[];
  ticketHeader?: string;
  statusHeader?: string;
  statusValue?: string;
}): MailSectionItem {
  const {
    title,
    subtitle,
    tickets,
    ticketHeader = "PMS Ticket",
    statusHeader = "Status / Remarks",
    statusValue,
  } = options;

  const columns: MailTableColumn<string>[] = statusValue
    ? [
        { header: ticketHeader, mono: true, value: (t) => t },
        { header: statusHeader, value: () => statusValue },
      ]
    : [{ header: ticketHeader, mono: true, value: (t) => t }];

  const mdTable = renderMarkdownDataTable(tickets, columns);
  const htmlTable = renderMailDataTable(tickets, columns);

  const mailTextBody = subtitle ? `${subtitle}\n${mdTable}` : mdTable;
  const mailHtmlBody = subtitle
    ? `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(subtitle)}</p>${htmlTable}`
    : htmlTable;
  const postListText = tickets.map((t) => `• ${t}`).join("\n");
  const postListHtml = tickets.map((t) => `• ${escapeMailHtml(t)}`).join("<br>");

  return {
    title,
    subtitle,
    mailTextBody,
    mailHtmlBody,
    postTextBody: subtitle ? `${subtitle}\n${postListText}` : postListText,
    postHtmlBody: `<p style="margin: 4px 0 8px 0;">${subtitle ? `${escapeMailHtml(subtitle)}<br/>` : ""}${postListHtml}</p>`,
  };
}

function buildExceptionsBlock(
  sections: MailSectionItem[],
  sectionNumber: number
): {
  exceptionsMailText: string;
  exceptionsMailHtml: string;
  exceptionsPostText: string;
  exceptionsPostHtml: string;
} {
  if (sections.length === 0) {
    return {
      exceptionsMailText: "",
      exceptionsMailHtml: "",
      exceptionsPostText: "",
      exceptionsPostHtml: "",
    };
  }

  const exceptionsMailText =
    `\n\n${sectionNumber}. Ticket-wise Cancellation Exceptions\n\n` +
    sections
      .map((item, idx) => `${String.fromCharCode(65 + idx)}. ${item.title}\n${item.mailTextBody}`)
      .join("\n\n");

  const exceptionsMailHtml =
    `\n  <p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">${sectionNumber}. Ticket-wise Cancellation Exceptions</p>` +
    sections
      .map(
        (item, idx) =>
          `\n  <p style="font-weight: bold; font-size: 12pt; margin: 12px 0 4px 0;">${String.fromCharCode(65 + idx)}. ${escapeMailHtml(item.title)}</p>\n  ${item.mailHtmlBody}`
      )
      .join("");

  const exceptionsPostText =
    `\n\n━━━━━━━━━━━━━━━━━━━━\n${sectionNumber}. TICKET-WISE EXCEPTION DETAILS\n\n` +
    sections
      .map((item, idx) => `${String.fromCharCode(65 + idx)}. ${item.title}\n${item.postTextBody}`)
      .join("\n\n");

  const exceptionsPostHtml =
    `<p>━━━━━━━━━━━━━━━━━━━━</p><p><strong>${sectionNumber}. TICKET-WISE EXCEPTION DETAILS</strong></p>` +
    sections
      .map(
        (item, idx) =>
          `<p><strong>${String.fromCharCode(65 + idx)}. ${escapeMailHtml(item.title)}</strong></p>${item.postHtmlBody}`
      )
      .join("");

  return {
    exceptionsMailText,
    exceptionsMailHtml,
    exceptionsPostText,
    exceptionsPostHtml,
  };
}

function buildApprovalRequirementSection(options: {
  sectionNumber: number;
  groupLabel: "NAMO" | "NON-NAMO";
  approvals: string[];
  tickets: string[];
  requiredApprovalSummary: string;
}): {
  mailText: string;
  mailHtml: string;
  postText: string;
  postHtml: string;
} {
  const { sectionNumber, groupLabel, approvals, tickets, requiredApprovalSummary } = options;
  if (tickets.length === 0) {
    return { mailText: "", mailHtml: "", postText: "", postHtml: "" };
  }

  const plural = approvals.length > 1;
  const cols: MailTableColumn<string>[] = [
    { header: "PMS Ticket", mono: true, value: (t) => t },
    { header: "Required Approval", value: () => requiredApprovalSummary },
  ];

  const mdTable = renderMarkdownDataTable(tickets, cols);
  const htmlTable = renderMailDataTable(tickets, cols);
  const bulletsText = approvals.map((a) => `• ${a}`).join("\n");
  const bulletsHtml = approvals.map((a) => `<li>${escapeMailHtml(a)}</li>`).join("");
  const approvalWord = plural ? "approvals" : "approval";
  const verbWord = plural ? "are" : "is";

  const mailText = `\n\n${sectionNumber}. ${groupLabel} PMS Cancellation – Approval Requirement\n\nCancellation of ${groupLabel} PMS tickets requires the following mandatory ${approvalWord}:\n\n${bulletsText}\n\nThe ${tickets.length} ${groupLabel} PMS tickets will remain pending until the required ${approvalWord} ${verbWord} obtained:\n${mdTable}`;

  const mailHtml = `\n  <p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">${sectionNumber}. ${groupLabel} PMS Cancellation – Approval Requirement</p>
  <p style="margin: 0 0 6px 0;">Cancellation of ${groupLabel} PMS tickets requires the following mandatory ${approvalWord}:</p>
  <ul style="margin: 0 0 8px 20px; padding: 0;">
    ${bulletsHtml}
  </ul>
  <p style="margin: 0 0 6px 0;">The <strong>${tickets.length} ${groupLabel} PMS tickets</strong> will remain pending until the required ${approvalWord} ${verbWord} obtained:</p>
  ${htmlTable}`;

  const postTicketsList = tickets.map((t) => `• ${t}`).join("\n");
  const postTicketsHtml = tickets.map((t) => `• ${escapeMailHtml(t)}`).join("<br/>");
  const postText = `\n\n━━━━━━━━━━━━━━━━━━━━\n${sectionNumber}. ${groupLabel} PMS – APPROVAL REQUIREMENT\n\n${groupLabel} PMS ticket cancellation requires the following mandatory ${approvalWord}:\n\n${bulletsText}\n\nThe ${tickets.length} ${groupLabel} PMS tickets will remain pending until the required ${approvalWord} ${verbWord} obtained:\n${postTicketsList}`;
  const postHtml = `<p>━━━━━━━━━━━━━━━━━━━━</p><p><strong>${sectionNumber}. ${groupLabel} PMS – APPROVAL REQUIREMENT</strong></p><p>${groupLabel} PMS ticket cancellation requires the following mandatory ${approvalWord}:</p><p>${approvals.map((a) => `• ${escapeMailHtml(a)}`).join("<br/>")}</p><p>The <strong>${tickets.length} ${groupLabel} PMS tickets</strong> will remain pending until the required ${approvalWord} ${verbWord} obtained:</p><p>${postTicketsHtml}</p>`;

  return { mailText, mailHtml, postText, postHtml };
}

/**
 * Render a clean, neutral HTML table for rich HTML emails.
 * Retained for backwards compatibility with any caller passing title/subtitle/items.
 */
export function renderHtmlBox(
  title: string,
  subtitle?: string,
  items: string[] = [],
  _borderColor?: string,
  _bgColor?: string,
  _titleColor?: string,
  _itemColor?: string
): string {
  const cleanItems = items
    .map((it) => it.replace(/^\s*[•\-\*]\s*/, "").trim())
    .filter(Boolean);
  if (cleanItems.length === 0) return "";

  const htmlTable = renderMailDataTable(cleanItems, [
    { header: "Ticket Number", mono: true, value: (item) => item },
  ]);

  const highCountNotice =
    cleanItems.length > 20
      ? `<p style="margin: 6px 0 0 0; font-size: 11px; font-style: italic; color: inherit;">Note: High volume (${cleanItems.length} tickets &gt; 20). Detailed breakdown attached in Excluded Insights Sheet (.xlsx).</p>`
      : "";

  return `<p style="font-weight: bold; font-size: 12pt; margin: 12px 0 4px 0;">${escapeMailHtml(title)}</p>${subtitle ? `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(subtitle)}</p>` : ""}${htmlTable}${highCountNotice}`;
}

function buildParentLinkedExceptionSection<
  T extends { ticket: string; parentWorkOrderId?: string; parentTicket?: string; parentId?: string }
>(rows: T[]): MailSectionItem {
  const columns: MailTableColumn<T>[] = [
    { header: "PMS Ticket", mono: true, value: (r) => r.ticket },
    {
      header: "Linked BLK / Parent Ticket",
      mono: true,
      value: (r) => r.parentTicket || r.parentWorkOrderId || r.parentId || "—",
    },
  ];
  return {
    title: `Parent / BLK Ticket Linked (Total: ${rows.length})`,
    mailTextBody: renderMarkdownDataTable(rows, columns),
    mailHtmlBody: renderMailDataTable(rows, columns),
    postTextBody: rows
      .map(
        (r, idx) =>
          `${idx + 1}. PMS Ticket: ${r.ticket}\n   ↳ Linked BLK/Parent Ticket: ${r.parentTicket || r.parentWorkOrderId || r.parentId || "—"}`
      )
      .join("\n\n"),
    postHtmlBody: rows
      .map(
        (r, idx) =>
          `<p style="margin: 4px 0 6px 0;">${idx + 1}. PMS Ticket: <strong>${escapeMailHtml(r.ticket)}</strong><br/>&nbsp;&nbsp;&nbsp;↳ Linked BLK/Parent Ticket: <strong>${escapeMailHtml(r.parentTicket || r.parentWorkOrderId || r.parentId || "—")}</strong></p>`
      )
      .join(""),
  };
}

function buildExcludedAuditSegment<
  T extends {
    ticket: string;
    skipReason?: string;
    accountGroupName?: string;
    parentWorkOrderId?: string;
    parentTicket?: string;
    status?: string;
  }
>(rows: T[], heading: string): { text: string; html: string } {
  if (rows.length === 0) return { text: "", html: "" };
  const columns: MailTableColumn<T>[] = [
    { header: "Ticket Number", mono: true, bold: true, value: (r) => r.ticket },
    { header: "Reason", value: (r) => r.skipReason || "Excluded" },
    { header: "Group", value: (r) => r.accountGroupName || "—" },
    { header: "Parent WorkOrder", mono: true, value: (r) => r.parentWorkOrderId || r.parentTicket || "—" },
    { header: "Status", value: (r) => r.status || "—" },
  ];
  return {
    text: `${heading}\n\n${renderMarkdownDataTable(rows, columns)}`,
    html: `<p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">${escapeMailHtml(heading)}</p>${renderMailDataTable(rows, columns, { maxWidth: 700, cellPadding: "6px 10px" })}`,
  };
}

function assembleCancellationOutputs(options: {
  mailIntroText: string;
  mailIntroHtml: string;
  postIntroText: string;
  postIntroHtml: string;
  summaryRows: SummaryCountRow[];
  totalRow: { label: string; count: number };
  postSummaryRows: { label: string; count: number }[];
  approvalSection?: { mailText: string; mailHtml: string; postText: string; postHtml: string };
  exceptionSections?: MailSectionItem[];
  extraText?: string;
  extraHtml?: string;
}): { mailText: string; mailHtml: string; postText: string; postHtml: string } {
  const {
    mailIntroText,
    mailIntroHtml,
    postIntroText,
    postIntroHtml,
    summaryRows,
    totalRow,
    postSummaryRows,
    approvalSection,
    exceptionSections = [],
    extraText = "",
    extraHtml = "",
  } = options;

  const { mailTextTable, mailHtmlTable } = renderSummaryCountTables(summaryRows, totalRow);
  const hasApproval = Boolean(approvalSection && approvalSection.mailText);
  const exceptionsSectionNum = hasApproval ? 3 : 2;
  const exceptions = buildExceptionsBlock(exceptionSections, exceptionsSectionNum);

  const postTextSummary = [
    ...postSummaryRows.map((r) => `• ${r.label}: ${r.count}`),
    `• ${totalRow.label}: ${totalRow.count}`,
  ].join("\n");
  const postHtmlSummary = [
    ...postSummaryRows.map((r) => `• ${escapeMailHtml(r.label)}: <strong>${r.count}</strong>`),
    `• ${escapeMailHtml(totalRow.label)}: <strong>${totalRow.count}</strong>`,
  ].join("<br/>");

  const mailText = `Dear Team,\n\n${mailIntroText}\n\n1. PMS Ticket Cancellation Summary\n\n${mailTextTable}${approvalSection?.mailText || ""}${exceptions.exceptionsMailText}${extraText}`;

  const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">
  ${renderEmailHeader("Dear Team,")}
  <p style="margin: 0 0 10px 0;">${mailIntroHtml}</p>
  <p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">1. PMS Ticket Cancellation Summary</p>
  ${mailHtmlTable}${approvalSection?.mailHtml || ""}${exceptions.exceptionsMailHtml}${extraHtml}
</div>`;

  const postText = `📢 PMS TICKET CANCELLATION – EXECUTION SUMMARY\n\n${postIntroText}\n\n━━━━━━━━━━━━━━━━━━━━\n1. PMS TICKET CANCELLATION SUMMARY\n\n${postTextSummary}${approvalSection?.postText || ""}${exceptions.exceptionsPostText}${extraText}`;

  const postHtml = `<p>📢 <strong>PMS TICKET CANCELLATION – EXECUTION SUMMARY</strong></p><p>${postIntroHtml}</p><p>━━━━━━━━━━━━━━━━━━━━</p><p><strong>1. PMS TICKET CANCELLATION SUMMARY</strong></p><p>${postHtmlSummary}</p>${approvalSection?.postHtml || ""}${exceptions.exceptionsPostHtml}${extraHtml}`;

  return { mailText, mailHtml, postText, postHtml };
}

/**
 * ALGO 1 – Ticket Classification, CCO Cancellation Filtering & Approval Logic
 *
 * Centralized ticket classification and filtering for all pasted ticket numbers.
 * Identifies ticket types based on starting character, restricts CCO cancellation to
 * eligible tickets (B, S, C, D, X, I), excludes Auto PMS (A) tickets from CCO cancellation
 * while retaining all tickets in the master collection (ALL_TICKETS), and generates
 * department-based approval segments for Auto PMS tickets.
 */

export type TicketType =
  | "Breakdown" // B
  | "Service" // S
  | "Commissioning" // C
  | "Auto PMS" // A
  | "Demo" // D
  | "Stock Defective" // X
  | "Installation" // I
  | "Other";

export interface ClassifiedTicket {
  ticket: string;
  prefix: string;
  type: TicketType;
  isEligibleForCCO: boolean;
  departmentCode?: string;
  approvalsRequired: ("Suraj Sir" | "Vishal Sir")[];
}

export interface TicketClassificationResult {
  allTickets: string[]; // Master collection (retains ALL tickets including A)
  ccoCancellationTickets: string[]; // Eligible for CCO cancellation (B, C, S, D, X, I, and other non-A)
  autoPmsTickets: string[]; // Auto PMS tickets (A)
  classifiedItems: ClassifiedTicket[];
  typeCounts: Record<TicketType, number>;
  ucpgTickets: { ticket: string; isBlankDept: boolean; deptCode?: string }[];
  cpsdTickets: { ticket: string; isBlankDept: boolean; deptCode?: string }[];
  blankDeptTickets: string[];
  approvalSegmentText: string;
}

export const UCPG_DEPARTMENT_CODES = ["52", "43", "58"];

/**
 * Identify ticket type based on first character
 */
export function classifyTicketPrefix(ticket: string): { prefix: string; type: TicketType; isEligibleForCCO: boolean } {
  const clean = ticket.trim().toUpperCase();
  const prefix = clean.charAt(0);

  switch (prefix) {
    case "B":
      return { prefix: "B", type: "Breakdown", isEligibleForCCO: true };
    case "S":
      return { prefix: "S", type: "Service", isEligibleForCCO: true };
    case "C":
      return { prefix: "C", type: "Commissioning", isEligibleForCCO: true };
    case "A":
      return { prefix: "A", type: "Auto PMS", isEligibleForCCO: false };
    case "D":
      return { prefix: "D", type: "Demo", isEligibleForCCO: true };
    case "X":
      return { prefix: "X", type: "Stock Defective", isEligibleForCCO: true };
    case "I":
      return { prefix: "I", type: "Installation", isEligibleForCCO: true };
    default:
      return { prefix: prefix || "?", type: "Other", isEligibleForCCO: prefix !== "A" };
  }
}

/**
 * Determine approval requirement for Auto PMS tickets based on department code.
 * - UCPG (52, 43, 58) -> Suraj Sir
 * - All other departments (CPSD) -> Vishal Sir
 * - Blank / Null / Unavailable -> Both Suraj Sir and Vishal Sir
 */
export function getAutoPMSApproval(departmentCode?: string | null): ("Suraj Sir" | "Vishal Sir")[] {
  if (
    departmentCode === null ||
    departmentCode === undefined ||
    String(departmentCode).trim() === ""
  ) {
    return ["Suraj Sir", "Vishal Sir"];
  }

  const deptTrimmed = String(departmentCode).trim().toUpperCase();
  if (UCPG_DEPARTMENT_CODES.includes(deptTrimmed) || deptTrimmed === "UCPG") {
    return ["Suraj Sir"];
  }

  return ["Vishal Sir"];
}

/**
 * Detects if a string or error message contains Salesforce ENTITY_IS_LOCKED error.
 * e.g. "ENTITY_IS_LOCKED: This record is locked. If you need to edit it, contact your admin. []"
 */
export function isEntityLockedError(val?: string | null): boolean {
  if (!val) return false;
  const lower = String(val).toLowerCase();
  return (
    lower.includes("entity_is_locked") ||
    lower.includes("this record is locked") ||
    lower.includes("record is locked") ||
    lower.includes("record locked") ||
    lower.includes("approval pending") ||
    lower.includes("approval sent") ||
    lower.includes("approval send") ||
    lower.includes("approval_sent") ||
    lower.includes("approval_send") ||
    lower.includes("is_approval_sent") ||
    lower.includes("is_approval_send")
  );
}

/**
 * Clean a ticket token (remove quotes, brackets, spaces, uppercase)
 */
export function cleanTicketToken(token?: string | null): string {
  if (!token) return "";
  if (isEntityLockedError(token)) return "";
  return String(token)
    .replace(/[\u200B-\u200D\uFEFF\u00A0\s]+/g, "")
    .replace(/^['"“‘\[\(<]+|['"”’\]\)>;,.]+$/g, "")
    .trim()
    .toUpperCase();
}

/**
 * Extracts tickets and optional inline department codes from raw input text or tokens.
 * Handles:
 * "A123456 52"
 * "A123456, 52"
 * "A123456\t52"
 * "B12345\nA23456"
 */
export function extractTicketsAndDepartments(input: string | string[]): {
  ticket: string;
  deptCode?: string;
}[] {
  const results: { ticket: string; deptCode?: string }[] = [];
  const lines = Array.isArray(input) ? input : input.split(/[\r\n]+/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Split line tokens by tab, comma, or spaces
    const parts = trimmed.split(/[\t, ]+/).filter(Boolean);
    if (parts.length === 0) continue;

    const rawTkt = parts[0];
    if (!rawTkt) continue;
    const cleanTkt = cleanTicketToken(rawTkt);
    if (!cleanTkt) continue;

    let deptCode: string | undefined = undefined;
    if (parts.length > 1 && parts[1]) {
      const candidateDept = parts[1].trim();
      // If it looks like a department code or identifier (numeric or short word)
      if (/^\d{1,5}$/.test(candidateDept) || /^(UCPG|CPSD)$/i.test(candidateDept)) {
        deptCode = candidateDept;
      }
    }

    results.push({ ticket: cleanTkt, deptCode });
  }

  return results;
}

/**
 * Centralized ticket classification and filtering function (ALGO 1)
 *
 * @param input Raw text from textarea or array of ticket tokens
 * @param externalDeptMap Optional explicit Map of ticket to departmentCode
 */
export function processAlgo1TicketClassification(
  input: string | string[],
  externalDeptMap?: Map<string, string>
): TicketClassificationResult {
  const extracted = extractTicketsAndDepartments(input);

  const allTickets: string[] = [];
  const ccoCancellationTickets: string[] = [];
  const autoPmsTickets: string[] = [];
  const classifiedItems: ClassifiedTicket[] = [];

  const typeCounts: Record<TicketType, number> = {
    Breakdown: 0,
    Service: 0,
    Commissioning: 0,
    "Auto PMS": 0,
    Demo: 0,
    "Stock Defective": 0,
    Installation: 0,
    Other: 0,
  };

  const ucpgTickets: { ticket: string; isBlankDept: boolean; deptCode?: string }[] = [];
  const cpsdTickets: { ticket: string; isBlankDept: boolean; deptCode?: string }[] = [];
  const blankDeptTickets: string[] = [];

  const seenTickets = new Set<string>();

  for (const item of extracted) {
    const cleanTkt = item.ticket;
    if (seenTickets.has(cleanTkt)) continue;
    seenTickets.add(cleanTkt);

    // Rule 1 & Rule 6: ALL_TICKETS retains EVERY ticket pasted
    allTickets.push(cleanTkt);

    const { prefix, type, isEligibleForCCO } = classifyTicketPrefix(cleanTkt);
    typeCounts[type] = (typeCounts[type] || 0) + 1;

    // Determine department code: check external dept map first, then inline deptCode
    const deptCode = externalDeptMap?.get(cleanTkt) ?? item.deptCode;
    const isBlankDept = !deptCode || deptCode.trim() === "";

    if (prefix === "A") {
      // Auto PMS Ticket: Excluded from CCO cancellation
      autoPmsTickets.push(cleanTkt);
      const approvals = getAutoPMSApproval(deptCode);

      if (isBlankDept) {
        blankDeptTickets.push(cleanTkt);
        // Important: A blank department ticket must appear under both approval sections
        ucpgTickets.push({ ticket: cleanTkt, isBlankDept: true });
        cpsdTickets.push({ ticket: cleanTkt, isBlankDept: true });
      } else if (UCPG_DEPARTMENT_CODES.includes(deptCode.trim()) || deptCode.trim().toUpperCase() === "UCPG") {
        ucpgTickets.push({ ticket: cleanTkt, isBlankDept: false, deptCode: deptCode.trim() });
      } else {
        cpsdTickets.push({ ticket: cleanTkt, isBlankDept: false, deptCode: deptCode.trim() });
      }

      classifiedItems.push({
        ticket: cleanTkt,
        prefix,
        type,
        isEligibleForCCO: false,
        departmentCode: deptCode,
        approvalsRequired: approvals,
      });
    } else {
      // Rule 3: Send only B, C, S, D, X, I (and other non-A) tickets to CCO cancellation
      ccoCancellationTickets.push(cleanTkt);

      classifiedItems.push({
        ticket: cleanTkt,
        prefix,
        type,
        isEligibleForCCO: isEligibleForCCO,
        departmentCode: deptCode,
        approvalsRequired: [],
      });
    }
  }

  // Generate the formatted approval notice statement
  let approvalSegmentText = "";
  if (autoPmsTickets.length > 0) {
    const lines: string[] = [];
    lines.push("Note: The following Auto PMS ticket(s) cannot be processed for cancellation through the CCO page:");
    lines.push(autoPmsTickets.join(", "));
    lines.push("");
    lines.push("In order to cancel the following Auto PMS tickets, the respective approvals are required:\n");

    if (ucpgTickets.length > 0) {
      lines.push("UCPG – Suraj Sir's Approval");
      for (const item of ucpgTickets) {
        lines.push(`- ${item.ticket}${item.isBlankDept ? " (Department unavailable)" : ` (Dept: ${item.deptCode})`}`);
      }
      lines.push("");
    }

    if (cpsdTickets.length > 0) {
      lines.push("CPSD – Vishal Sir's Approval");
      for (const item of cpsdTickets) {
        lines.push(`- ${item.ticket}${item.isBlankDept ? " (Department unavailable)" : ` (Dept: ${item.deptCode})`}`);
      }
      lines.push("");
    }

    approvalSegmentText = lines.join("\n").trim();
  }

  return {
    allTickets,
    ccoCancellationTickets,
    autoPmsTickets,
    classifiedItems,
    typeCounts,
    ucpgTickets,
    cpsdTickets,
    blankDeptTickets,
    approvalSegmentText,
  };
}

// =============================================================================
// ALGO 2 – NAMO Page Auto PMS Cancellation Filtering & Output Logic
// =============================================================================

export type NamoAccountGroupCategory = "NAMO" | "NON-NAMO" | "UNCLASSIFIED";

export interface NamoTicketItem {
  ticket: string; // Complete ticket number (e.g. A123456)
  id?: string; // Salesforce Id (e.g. 0WONy000008eHgfOAE)
  accountGroupName: string; // Raw or normalized Account Group Name (e.g. "NAMO", "NON NAMO")
  accountGroupCategory: NamoAccountGroupCategory;
  accountName: string; // Account/Customer Name (e.g. "ABC Enterprises")
  isEligibleForCancellation: boolean;
  status?: string;
  fgr?: string;
  isAutoPms: boolean;
  parentWorkOrderId?: string;
  parentTicket?: string;
  isChild?: boolean;
  skipReason?: string;
  isApprovalSent?: boolean;
  isMrCreated?: boolean;
  isLocked?: boolean;
}

export interface NamoAlgo2Result {
  allAutoPmsTickets: string[]; // Collection A: ALL_AUTO_PMS_TICKETS
  namoCancellationTickets: NamoTicketItem[]; // Collection B: NAMO_CANCELLATION_TICKETS (eligible for cancellation)
  nonNamoTickets: NamoTicketItem[]; // Collection C: NON_NAMO_TICKETS (excluded from cancellation - Condition 2)
  parentWorkOrderTickets: NamoTicketItem[]; // Excluded: ParentWorkOrderId is present (Condition 3)
  completedOrCanceledTickets: NamoTicketItem[]; // Excluded: Status is in ('Completed','Canceled') (Condition 3)
  canceledTickets?: NamoTicketItem[]; // Excluded: Status is Canceled / Cancelled
  completedTickets?: NamoTicketItem[]; // Excluded: Status is Completed / Closed / Resolved
  unclassifiedTickets: NamoTicketItem[]; // Blank / Unknown Account Group Type (unverified)
  approvalPendingTickets: NamoTicketItem[]; // Excluded: Approval Pending / Locked in Salesforce
  mrCreatedTickets: NamoTicketItem[]; // Excluded: MR Raised / Material Request Created
  nonAutoPmsTickets: string[]; // Any tickets not starting with A (Condition 1)
  allRecords: NamoTicketItem[];
  allSkippedTickets: NamoTicketItem[]; // Combined list of all excluded/skipped tickets with reasons
  nonNamoMailSegmentText: string;
  nonNamoMailSegmentHtml: string;
  nonNamoPostSegmentText: string;
  nonNamoPostSegmentHtml: string;
  excludedSegmentText: string;
  excludedSegmentHtml: string;
  namoMailOutputText: string;
  namoMailOutputHtml: string;
  namoPostOutputText: string;
  namoPostOutputHtml: string;
}

/**
 * Classify Account Group Type into NAMO, NON-NAMO, or UNCLASSIFIED
 * Rule 2 & 6:
 * - NAMO = Eligible
 * - NON-NAMO = Excluded
 * - Blank / Unknown = Do not process until verified (UNCLASSIFIED)
 */
export function sanitizeAccountName(val?: string | null): string {
  if (!val) return "—";
  const trimmed = String(val).trim();
  const lower = trimmed.toLowerCase();
  if (
    lower === "false" ||
    lower === "true" ||
    lower === "null" ||
    lower === "undefined" ||
    lower === "-" ||
    lower === "—" ||
    lower === "_" ||
    lower === "n/a" ||
    lower === "na" ||
    lower === "[account]" ||
    lower === "account" ||
    SF_ID_REGEX.test(trimmed)
  ) {
    return "—";
  }
  return trimmed;
}

export function classifyNamoAccountGroup(rawGroup?: string | null): {
  category: NamoAccountGroupCategory;
  normalizedGroup: string;
} {
  if (!rawGroup) {
    return { category: "UNCLASSIFIED", normalizedGroup: "Blank / Unknown" };
  }
  const clean = String(rawGroup)
    .replace(/['"\s\u00A0\u200B\uFEFF[\]]+/g, " ")
    .trim();
  if (!clean) {
    return { category: "UNCLASSIFIED", normalizedGroup: "Blank / Unknown" };
  }
  const upper = clean.toUpperCase();

  // Explicit dummy / empty representations in Salesforce exports
  if (
    upper === "NULL" ||
    upper === "UNDEFINED" ||
    upper === "N/A" ||
    upper === "NA" ||
    upper === "-" ||
    upper === "—" ||
    upper === "–" ||
    upper === "_" ||
    upper === "[ACCOUNT]" ||
    upper === "ACCOUNT" ||
    upper === "BLANK" ||
    upper === "UNKNOWN" ||
    upper === "NONE" ||
    upper === "FALSE" ||
    upper === "TRUE" ||
    SF_ID_REGEX.test(clean.replace(/['"\s]/g, ""))
  ) {
    return { category: "UNCLASSIFIED", normalizedGroup: "Blank / Unknown" };
  }

  // 1. Explicit NON-NAMO check (must check NON-NAMO before plain NAMO)
  if (
    upper === "NON-NAMO" ||
    upper === "NON NAMO" ||
    upper === "NON_NAMO" ||
    upper === "NONNAMO" ||
    upper.includes("NON-NAMO") ||
    upper.includes("NON NAMO") ||
    upper.includes("NON_NAMO") ||
    upper.includes("NONNAMO") ||
    upper.startsWith("NON ") ||
    upper.startsWith("NON-") ||
    upper.startsWith("NON_")
  ) {
    return { category: "NON-NAMO", normalizedGroup: "NON-NAMO" };
  }

  // 2. Explicit NAMO check (any group with NAMO that does NOT contain NON)
  if (upper === "NAMO" || upper.includes("NAMO")) {
    return { category: "NAMO", normalizedGroup: "NAMO" };
  }

  // 3. Other explicit account groups (e.g. "CPSD", "ENTERPRISE", "RETAIL", "GOVERNMENT")
  return { category: "NON-NAMO", normalizedGroup: clean };
}

/**
 * Smart heuristic to check if a Parent WorkOrder is present.
 * Inspects both ParentWorkOrderId and ParentTicket (e.g. BLK... ticket).
 * Correctly distinguishes null/empty/dummy representations in Salesforce exports.
 */
export function isParentWorkOrderPresent(
  parentWorkOrderId?: string | null,
  parentTicket?: string | null
): { hasParent: boolean; parentIdentifier?: string } {
  // Check parent ticket first (e.g. BLK25113030694566 or another parent ticket number)
  if (parentTicket && String(parentTicket).trim()) {
    const rawTicket = String(parentTicket).trim();
    // A ticket cannot have spaces and must contain digits
    if (!/\s/.test(rawTicket) && /\d/.test(rawTicket)) {
      const ptClean = cleanTicketToken(rawTicket);
      if (
        ptClean &&
        ptClean !== "NULL" &&
        ptClean !== "UNDEFINED" &&
        ptClean !== "NONE" &&
        ptClean !== "NA" &&
        ptClean !== "-" &&
        ptClean !== "—" &&
        ptClean !== "[WORKORDER]" &&
        ptClean !== "WORKORDER" &&
        ptClean.length >= 4 &&
        !ptClean.toUpperCase().startsWith("02I")
      ) {
        return { hasParent: true, parentIdentifier: ptClean };
      }
    }
  }

  // Check parentWorkOrderId (e.g. 0WONy00000MkzWsOAJ)
  if (parentWorkOrderId && String(parentWorkOrderId).trim()) {
    const raw = String(parentWorkOrderId)
      .replace(/['"\s\u00A0\u200B\uFEFF[\]]+/g, "")
      .trim();
    const lower = raw.toLowerCase();
    if (
      raw &&
      lower !== "null" &&
      lower !== "undefined" &&
      lower !== "none" &&
      lower !== "na" &&
      lower !== "n/a" &&
      lower !== "-" &&
      lower !== "—" &&
      lower !== "–" &&
      lower !== "_" &&
      lower !== "workorder" &&
      lower !== "[workorder]" &&
      lower !== "false" &&
      lower !== "true" &&
      lower !== "000000000000000aaa" &&
      raw.length >= 5 &&
      /\d/.test(raw) &&
      !raw.toUpperCase().startsWith("02I")
    ) {
      return { hasParent: true, parentIdentifier: raw };
    }
  }

  return { hasParent: false };
}

/**
 * Smart heuristic to check if WorkOrder Status is Canceled.
 */
export function isStatusCanceled(status?: string | null): boolean {
  if (!status) return false;
  const lower = String(status).trim().toLowerCase();
  if (lower.includes("cancellation requested") || lower.includes("cancel requested")) return false;
  return lower === "canceled" || lower === "cancelled";
}

/**
 * Smart heuristic to check if WorkOrder Status is Completed / Closed.
 */
export function isStatusCompleted(status?: string | null): boolean {
  if (!status) return false;
  const lower = String(status).trim().toLowerCase();
  if (lower.includes("cancellation requested") || lower.includes("cancel requested")) return false;
  return (
    lower === "completed" ||
    lower === "closed" ||
    lower === "auto-completed" ||
    lower === "auto completed" ||
    lower === "resolved"
  );
}

/**
 * Smart heuristic to check if WorkOrder Status is Completed, Canceled, or Closed.
 * Note: 'Cancellation Requested' is an active/cancelable status and returns false!
 */
export function isStatusCompletedOrCanceled(status?: string | null): {
  isCompletedOrCanceled: boolean;
  isCanceled: boolean;
  isCompleted: boolean;
  cleanStatus: string;
} {
  if (!status) return { isCompletedOrCanceled: false, isCanceled: false, isCompleted: false, cleanStatus: "" };
  const clean = String(status).trim();
  const lower = clean.toLowerCase();

  // If status is 'Cancellation Requested' or 'Cancel Requested', it MUST be processed for cancellation!
  if (lower.includes("cancellation requested") || lower.includes("cancel requested")) {
    return { isCompletedOrCanceled: false, isCanceled: false, isCompleted: false, cleanStatus: clean };
  }

  const isCanceled = lower === "canceled" || lower === "cancelled";
  const isCompleted =
    lower === "completed" ||
    lower === "closed" ||
    lower === "auto-completed" ||
    lower === "auto completed" ||
    lower === "resolved";

  return { isCompletedOrCanceled: isCanceled || isCompleted, isCanceled, isCompleted, cleanStatus: clean };
}

function cleanCell(cell?: string | null): string {
  return String(cell ?? "")
    .replace(/^['"\s\u00A0\u200B\uFEFF]+|['"\s\u00A0\u200B\uFEFF]+$/g, "")
    .trim();
}

const SF_ID_REGEX = /^[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/;

/**
 * ALGO 2: Process Step 3 input for NAMO cancellation page
 * Handles TSV (Salesforce Dev Console result), Markdown tables, CSV, or line-delimited input.
 * Strictly enforces:
 * - Condition 1: Only Auto PMS tickets starting with 'A' (Non-A tickets like B, C, I, X, D, S are skipped)
 * - Condition 2: Group must be strictly NAMO (NON-NAMO and Blank/Unknown are excluded)
 * - Condition 3: ParentWorkOrderId must be null (Child work orders with parent present are excluded)
 * - Condition 3: Status must NOT be Completed or Canceled (terminal statuses are excluded)
 */
export function processAlgo2NamoClassification(
  input: string,
  fallbackTickets: string[] = []
): NamoAlgo2Result {
  if (!input || !input.trim()) {
    return {
      allAutoPmsTickets: [],
      namoCancellationTickets: [],
      nonNamoTickets: [],
      parentWorkOrderTickets: [],
      completedOrCanceledTickets: [],
      canceledTickets: [],
      completedTickets: [],
      unclassifiedTickets: [],
      approvalPendingTickets: [],
      mrCreatedTickets: [],
      nonAutoPmsTickets: [],
      allRecords: [],
      allSkippedTickets: [],
      nonNamoMailSegmentText: "",
      nonNamoMailSegmentHtml: "",
      nonNamoPostSegmentText: "",
      nonNamoPostSegmentHtml: "",
      excludedSegmentText: "",
      excludedSegmentHtml: "",
      namoMailOutputText: "",
      namoMailOutputHtml: "",
      namoPostOutputText: "",
      namoPostOutputHtml: "",
    };
  }

  const lines = input.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  let ticketCol = -1;
  let groupCol = -1;
  let accountNameCol = -1;
  let idCol = -1;
  let statusCol = -1;
  let fgrCol = -1;
  let parentWorkOrderIdCol = -1;
  let parentTicketCol = -1;
  let isApprovalCol = -1;
  let isMrCol = -1;

  const records: NamoTicketItem[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Check if markdown table divider line (|---|---|)
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line)) {
      continue;
    }

    let rawTokens: string[] = [];
    if (line.includes("\t")) {
      rawTokens = line.split("\t").map(cleanCell);
    } else if (line.includes("|")) {
      rawTokens = line
        .split("|")
        .map(cleanCell)
        .filter((tok, idx, arr) => {
          // Filter edge empty tokens from leading/trailing pipe
          if ((idx === 0 || idx === arr.length - 1) && !tok) return false;
          return true;
        });
    } else if (line.includes('","') || (line.startsWith('"') && line.includes(','))) {
      rawTokens = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(cleanCell);
    } else {
      rawTokens = line.split(/[\t,]+/).map(cleanCell).filter(Boolean);
    }

    const lowerTokens = rawTokens.map((t) => t.toLowerCase().replace(/[^a-z0-9_.]/g, ""));

    // Check if header row (must not contain live ticket numbers or record IDs)
    const hasDataRecord = lowerTokens.some(
      (t) =>
        /^[a-z]\d{6,}$/i.test(t) ||
        /^0wo[a-z0-9]{12,15}$/i.test(t) ||
        /^02i[a-z0-9]{12,15}$/i.test(t)
    );

    const isHeader =
      !hasDataRecord &&
      lowerTokens.some(
        (t) =>
          t === "ticket_number_read_only__c" ||
          t === "parentworkorderid" ||
          t === "parentworkorder" ||
          t === "is_approval_sent__c" ||
          t === "is_mr_created__c" ||
          t === "account.group__c" ||
          t.includes("fgr") ||
          t === "status" ||
          t === "workorder.status" ||
          t === "ticket" ||
          t === "casenumber"
      );

    if (isHeader) {
      if (ticketCol === -1) {
        lowerTokens.forEach((token, idx) => {
          if (
            token.includes("parentworkorder.ticket") ||
            (token.includes("parent") && (token.includes("ticket") || token.includes("casenumber") || token.includes("number")))
          ) {
            parentTicketCol = idx;
          } else if (
            token === "parentworkorderid" ||
            (token.includes("parent") && (token.includes("id") || token.includes("workorder"))) &&
            !token.includes("ticket")
          ) {
            parentWorkOrderIdCol = idx;
          } else if (
            token === "ticket_number_read_only__c" ||
            ((token.includes("ticket") || token.includes("casenumber") || token === "number") && !token.includes("parent"))
          ) {
            if (ticketCol === -1 || token === "ticket_number_read_only__c") {
              ticketCol = idx;
            }
          } else if (token.includes("group") || token === "account.group__c") {
            groupCol = idx;
          } else if (token.includes("fgr") || token.includes("crbf")) {
            fgrCol = idx;
          } else if (
            (token.includes("account") || token.includes("customer")) &&
            !token.includes("group") &&
            !token.includes("id")
          ) {
            accountNameCol = idx;
          } else if (
            token === "id" ||
            (token.endsWith(".id") && !token.includes("parent")) ||
            token === "workorderid"
          ) {
            if (idCol === -1) idCol = idx;
          } else if (
            (token === "status" || token === "workorder.status" || token === "status__c") &&
            !token.includes("fgr") &&
            !token.includes("crbf") &&
            !token.includes("approval")
          ) {
            statusCol = idx;
          } else if (
            token === "is_approval_sent__c" ||
            token === "is_approval_send_c" ||
            token === "is_approval_sent" ||
            token === "is_approval_send" ||
            token.includes("approval_sent") ||
            token.includes("approval_send") ||
            token.includes("is_approval")
          ) {
            isApprovalCol = idx;
          } else if (
            token === "is_mr_created__c" ||
            token === "is_mr_created" ||
            token.includes("mr_created") ||
            token.includes("is_mr")
          ) {
            isMrCol = idx;
          }
        });
      }
      continue;
    }

    let ticket = "";
    let rawGroup = "";
    let accountName = "";
    let sfId = "";
    let status = "";
    let fgr = "";
    let parentWorkOrderId = "";
    let parentTicket = "";
    let isApprovalSent = false;
    let isMrCreated = false;

    if (ticketCol !== -1 && rawTokens[ticketCol]) {
      ticket = cleanTicketToken(rawTokens[ticketCol]);
      if (groupCol !== -1 && rawTokens[groupCol]) rawGroup = rawTokens[groupCol] || "";
      if (accountNameCol !== -1 && rawTokens[accountNameCol]) accountName = rawTokens[accountNameCol] || "";
      if (idCol !== -1 && rawTokens[idCol]) sfId = rawTokens[idCol] || "";
      if (fgrCol !== -1 && rawTokens[fgrCol]) fgr = rawTokens[fgrCol] || "";
      if (statusCol !== -1 && rawTokens[statusCol]) status = rawTokens[statusCol] || "";
      if (parentWorkOrderIdCol !== -1 && rawTokens[parentWorkOrderIdCol]) parentWorkOrderId = rawTokens[parentWorkOrderIdCol] || "";
      if (parentTicketCol !== -1 && rawTokens[parentTicketCol]) parentTicket = rawTokens[parentTicketCol] || "";
      if (isApprovalCol !== -1 && rawTokens[isApprovalCol]) {
        const v = (rawTokens[isApprovalCol] || "").toLowerCase().trim();
        isApprovalSent = v === "true" || v === "1" || v === "yes";
      }
      if (isMrCol !== -1 && rawTokens[isMrCol]) {
        const v = (rawTokens[isMrCol] || "").toLowerCase().trim();
        isMrCreated = v === "true" || v === "1" || v === "yes";
      }
    } else {
      // Headerless fallback
      // 1. Detect Asset ID (02i...) index if present in rawTokens
      let assetIdx = -1;
      for (let idx = 0; idx < rawTokens.length; idx++) {
        const rawTok = rawTokens[idx] || "";
        const cleanId = rawTok.replace(/['"]/g, "").trim();
        if (cleanId.toUpperCase().startsWith("02I") && SF_ID_REGEX.test(cleanId)) {
          assetIdx = idx;
          break;
        }
      }

      // In standard SOQL: ..., Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status, ParentWorkOrder...
      // The token directly after AssetId is the WorkOrder Status!
      // The token directly before AssetId is FGR_Approved_Reject_For_CRBF__c!
      if (assetIdx !== -1) {
        if (assetIdx + 1 < rawTokens.length) {
          const candStatus = (rawTokens[assetIdx + 1] || "").trim();
          if (candStatus && !candStatus.toUpperCase().startsWith("02I") && !candStatus.toUpperCase().startsWith("0WO")) {
            status = candStatus;
          }
        }
        if (assetIdx - 1 >= 0) {
          fgr = (rawTokens[assetIdx - 1] || "").trim();
        }
      }

      for (let tIdx = 0; tIdx < rawTokens.length; tIdx++) {
        // Skip tokens already consumed by AssetId, FGR, or Status from AssetId position
        if (assetIdx !== -1 && (tIdx === assetIdx || tIdx === assetIdx - 1 || tIdx === assetIdx + 1)) {
          continue;
        }

        const token = rawTokens[tIdx] || "";
        const ct = cleanTicketToken(token);
        const upper = token.trim().toUpperCase();

        // 1. Ticket Token Detection (must not contain spaces, must contain digits)
        const hasSpaces = /\s/.test(token.trim());
        const hasDigits = /\d/.test(token);

        if (
          !hasSpaces &&
          hasDigits &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) ||
            /^BLK\d+$/i.test(ct) ||
            (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
            parentTicket = ct;
          }
        } else if (!hasSpaces && hasDigits && upper.startsWith("BLK") && upper.length >= 5) {
          if (!ticket) {
            ticket = ct;
          } else {
            parentTicket = ct;
          }
        } else if (SF_ID_REGEX.test(token.replace(/['"]/g, "").trim())) {
          const cleanId = token.replace(/['"]/g, "").trim();
          const cleanIdUpper = cleanId.toUpperCase();
          if (cleanIdUpper.startsWith("02I")) {
            // Asset ID (02i...) - ignore for WorkOrder ID and ParentWorkOrderId
            continue;
          } else if (cleanIdUpper.startsWith("0WO")) {
            if (!sfId) {
              sfId = cleanId;
            } else if (!parentWorkOrderId) {
              parentWorkOrderId = cleanId;
            }
          } else {
            if (!sfId) {
              sfId = cleanId;
            } else if (!parentWorkOrderId) {
              parentWorkOrderId = cleanId;
            }
          }
        } else {
          if (
            upper === "NAMO" ||
            upper === "NON NAMO" ||
            upper === "NON-NAMO" ||
            upper === "NONNAMO" ||
            upper.startsWith("NAMO") ||
            upper.startsWith("NON ") ||
            upper.startsWith("NON-") ||
            upper.startsWith("NON_")
          ) {
            if (!rawGroup) rawGroup = token.trim();
          } else if (
            upper === "ACCEPTED" ||
            upper === "CANCELED" ||
            upper === "CANCELLED" ||
            upper === "COMPLETED" ||
            upper === "CLOSED" ||
            upper === "OPEN" ||
            upper === "NEW" ||
            upper === "IN PROGRESS" ||
            upper === "ON HOLD" ||
            upper === "PENDING" ||
            upper === "BUNDLED" ||
            upper === "CANCELLATION REQUESTED" ||
            upper === "CANCEL REQUESTED" ||
            upper === "AUTO-COMPLETED" ||
            upper === "AUTO COMPLETED" ||
            upper === "RESOLVED"
          ) {
            if (!status) status = token.trim();
          } else if (
            upper !== "FALSE" &&
            upper !== "TRUE" &&
            upper !== "NULL" &&
            upper !== "UNDEFINED" &&
            upper !== "[WORKORDER]" &&
            upper !== "_" &&
            upper !== "-" &&
            upper !== "—" &&
            upper !== "–" &&
            upper !== "WORKORDER" &&
            upper !== "N/A" &&
            upper !== "NA" &&
            upper !== "NONE" &&
            !SF_ID_REGEX.test(token.trim().replace(/['"]/g, "")) &&
            !/^[A-Z0-9]{8,}$/i.test(token.trim())
          ) {
            if (!accountName && token.trim().length > 1) {
              accountName = token.trim();
            }
          }
        }
      }

      // Space-separated line fallback: "A123456 NAMO ABC Enterprises"
      if (!ticket && line.trim()) {
        const spaceParts = line.trim().split(/\s+/);
        for (let sp = 0; sp < spaceParts.length; sp++) {
          const part = spaceParts[sp];
          const ct = cleanTicketToken(part);
          if (/^[A-Za-z]\d{6,}$/i.test(ct) || ct.length >= 7) {
            ticket = ct;
            const remaining = spaceParts.slice(sp + 1);
            if (remaining.length > 0 && remaining[0]) {
              const r0 = remaining[0].toUpperCase();
              if (r0 === "NAMO" || r0 === "NON" || r0.startsWith("NON-") || r0.startsWith("NON_")) {
                if (r0 === "NON" && remaining.length > 1 && remaining[1]?.toUpperCase() === "NAMO") {
                  rawGroup = "NON-NAMO";
                  accountName = remaining.slice(2).join(" ");
                } else {
                  rawGroup = remaining[0];
                  accountName = remaining.slice(1).join(" ");
                }
              } else {
                accountName = remaining.join(" ");
              }
            }
            break;
          }
        }
      }
    }

    if (!ticket) continue;
    if (seenTickets.has(ticket)) continue;
    seenTickets.add(ticket);

    // Smart heuristic check for Parent WorkOrder (checks parentWorkOrderId and parentTicket, handling dummy nulls)
    const parentCheck = isParentWorkOrderPresent(parentWorkOrderId, parentTicket);

    // Smart heuristic check for Status (checks completed, canceled, closed, etc., while preserving cancellation requested)
    const statusCheck = isStatusCompletedOrCanceled(status);

    // Condition 1: Must be PMS ticket starting with 'A'
    const isAutoPms = ticket.toUpperCase().startsWith("A");

    // Condition 2: Group classification (NAMO vs NON-NAMO vs UNCLASSIFIED)
    const { category, normalizedGroup } = classifyNamoAccountGroup(rawGroup);

    // Determine eligibility and skip reason for NAMO cancellation
    let isEligible = false;
    let skipReason: string | undefined = undefined;

    const isLocked =
      isEntityLockedError(status) ||
      isEntityLockedError(line) ||
      rawTokens.some(isEntityLockedError) ||
      isApprovalSent;

    if (isLocked || isApprovalSent) {
      isEligible = false;
      skipReason = "Approval Pending (Record Locked in Salesforce)";
    } else if (isMrCreated) {
      isEligible = false;
      skipReason = "MR Raised (Material Request Created / Is_MR_Created is true)";
    } else if (statusCheck.isCompletedOrCanceled) {
      // Prioritize terminal status check so already canceled/completed tickets are accurately classified
      isEligible = false;
      skipReason = statusCheck.isCanceled
        ? `Status is '${statusCheck.cleanStatus}' (Already Canceled)`
        : `Status is '${statusCheck.cleanStatus}' (Already Completed)`;
    } else if (!isAutoPms) {
      // Condition 1: Skip non-A tickets (B, C, I, X, D, S, etc.)
      isEligible = false;
      skipReason = `Non-PMS ticket (Starts with '${ticket.charAt(0) || "?"}' instead of 'A')`;
    } else if (parentCheck.hasParent) {
      // Condition 3: ParentWorkOrderId or Parent Ticket is present -> Skip even if group is NAMO
      isEligible = false;
      skipReason = `Parent WorkOrder present (${parentCheck.parentIdentifier || parentWorkOrderId || parentTicket})`;
    } else if (category === "NON-NAMO") {
      // Condition 2: Start with A but group is NON-NAMO -> Skip (page is strictly for NAMO cancellations)
      isEligible = false;
      skipReason = "NON-NAMO Group (Excluded from NAMO cancellation - Requires RM Approval)";
    } else if (category === "UNCLASSIFIED") {
      // Blank / Unknown group -> Hold for verification (never default to NAMO)
      isEligible = false;
      skipReason = "Blank / Unknown Account Group (Unverified)";
    } else {
      // All conditions satisfied: Starts with A, NAMO, ParentWorkOrderId is null, Status active
      isEligible = true;
    }

    // Zero-Tolerance Safety Guard for NAMO:
    // Under no circumstances allow cancellation if any condition fails!
    if (
      !isAutoPms ||
      category !== "NAMO" ||
      parentCheck.hasParent ||
      statusCheck.isCompletedOrCanceled ||
      isLocked ||
      isApprovalSent ||
      isMrCreated
    ) {
      isEligible = false;
    }

    records.push({
      ticket,
      id: sfId || undefined,
      accountGroupName: rawGroup.trim() || normalizedGroup,
      accountGroupCategory: category,
      accountName: sanitizeAccountName(accountName),
      status: status || undefined,
      fgr: fgr || undefined,
      parentWorkOrderId: parentCheck.hasParent ? (parentCheck.parentIdentifier || parentWorkOrderId || undefined) : undefined,
      parentTicket: parentTicket || undefined,
      isChild: parentCheck.hasParent,
      isEligibleForCancellation: isEligible,
      isAutoPms,
      skipReason,
      isApprovalSent: isApprovalSent || isLocked,
      isMrCreated,
      isLocked,
    });
  }

  // Collections per NAMO specifications
  const allAutoPmsTickets = records.filter((r) => r.isAutoPms).map((r) => r.ticket);
  const namoCancellationTickets = records.filter((r) => r.isEligibleForCancellation);
  const nonNamoTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      (r.skipReason?.includes("NON-NAMO") ||
        (r.isAutoPms &&
          r.accountGroupCategory === "NON-NAMO" &&
          !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled &&
          !r.isMrCreated &&
          !r.isLocked &&
          !r.isApprovalSent &&
          !r.isChild))
  );
  const parentWorkOrderTickets = records.filter(
    (r) => !r.isEligibleForCancellation && r.isChild
  );
  const completedOrCanceledTickets = records.filter(
    (r) => !r.isEligibleForCancellation && isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled
  );
  const canceledTickets = completedOrCanceledTickets.filter((r) => isStatusCanceled(r.status));
  const completedTickets = completedOrCanceledTickets.filter((r) => !isStatusCanceled(r.status));
  const unclassifiedTickets = records.filter(
    (r) => !r.isEligibleForCancellation && r.accountGroupCategory === "UNCLASSIFIED"
  );
  const approvalPendingTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      (r.isApprovalSent || r.isLocked || r.skipReason?.includes("Approval Pending"))
  );
  const mrCreatedTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      (r.isMrCreated || r.skipReason?.includes("MR Raised"))
  );
  const nonAutoPmsTickets = records.filter((r) => !r.isAutoPms).map((r) => r.ticket);
  const allSkippedTickets = records.filter((r) => !r.isEligibleForCancellation);

  // Generate NON-NAMO output segments for Mail and Post (backwards compatibility)
  let nonNamoMailSegmentText = "";
  let nonNamoMailSegmentHtml = "";
  let nonNamoPostSegmentText = "";
  let nonNamoPostSegmentHtml = "";

  if (nonNamoTickets.length > 0 || unclassifiedTickets.length > 0) {
    const lines: string[] = [];
    lines.push("NON-NAMO PMS Cancellation – Approval Requirement\n");
    lines.push("Cancellation of NON-NAMO PMS tickets requires the following mandatory approval:\n");
    lines.push("• RM Approval\n");
    lines.push(`The ${nonNamoTickets.length} NON-NAMO PMS tickets will remain pending until the required approval is obtained:\n`);
    lines.push(
      renderMarkdownDataTable(nonNamoTickets, [
        { header: "PMS Ticket", mono: true, value: (t) => t.ticket },
        { header: "Required Approval", value: () => "RM Approval" },
      ])
    );
    if (unclassifiedTickets.length > 0) {
      lines.push(
        `\nUnverified / Blank Group Tickets (${unclassifiedTickets.length}):\n${renderMarkdownDataTable(
          unclassifiedTickets,
          [
            { header: "PMS Ticket", mono: true, value: (t) => t.ticket },
            { header: "Status", value: () => "Unverified / Blank Group" },
          ]
        )}`
      );
    }
    nonNamoMailSegmentText = lines.join("\n");

    const nonNamoTktsStr = nonNamoTickets.map((t) => t.ticket).join(", ");
    const unclassifiedTktsStr = unclassifiedTickets.map((t) => t.ticket).join(", ");
    const nonNamoTableHtml = renderMailDataTable(nonNamoTickets, [
      { header: "PMS Ticket", mono: true, value: (t) => t.ticket },
      { header: "Required Approval", value: () => "RM Approval" },
    ]);
    const unclassifiedTableHtml =
      unclassifiedTickets.length > 0
        ? `<p style="font-weight: bold; font-size: 12pt; margin: 12px 0 4px 0;">Unverified / Blank Group Tickets (${unclassifiedTickets.length})</p>${renderMailDataTable(
            unclassifiedTickets,
            [
              { header: "PMS Ticket", mono: true, value: (t) => t.ticket },
              { header: "Status", value: () => "Unverified / Blank Group" },
            ]
          )}`
        : "";

    nonNamoMailSegmentHtml = `<p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">NON-NAMO PMS Cancellation – Approval Requirement</p>
  <p style="margin: 0 0 6px 0;">Cancellation of NON-NAMO PMS tickets requires the following mandatory approval:</p>
  <ul style="margin: 0 0 8px 20px; padding: 0;">
    <li>RM Approval</li>
  </ul>
  <p style="margin: 0 0 6px 0;">The <strong>${nonNamoTickets.length} NON-NAMO PMS tickets</strong> will remain pending until the required approval is obtained:</p>
  ${nonNamoTableHtml}${unclassifiedTableHtml}`;

    const postLines: string[] = [];
    postLines.push("NON-NAMO PMS – APPROVAL REQUIREMENT\n");
    postLines.push("NON-NAMO PMS ticket cancellation requires the following mandatory approval:\n");
    postLines.push("• RM Approval\n");
    postLines.push(`The ${nonNamoTickets.length} NON-NAMO PMS tickets will remain pending until the required approval is obtained:\n${nonNamoTktsStr}`);
    if (unclassifiedTickets.length > 0) {
      postLines.push(`\nUnverified / Blank Group Tickets (${unclassifiedTickets.length}):\n${unclassifiedTktsStr}`);
    }
    nonNamoPostSegmentText = postLines.join("\n");
    nonNamoPostSegmentHtml = `<p><strong>NON-NAMO PMS – APPROVAL REQUIREMENT</strong></p><p>NON-NAMO PMS ticket cancellation requires the following mandatory approval:</p><p>• RM Approval</p><p>The ${nonNamoTickets.length} NON-NAMO PMS tickets will remain pending until the required approval is obtained:</p><p>${nonNamoTktsStr}</p>${unclassifiedTickets.length > 0 ? `<p>Unverified / Blank Group Tickets (<strong>${unclassifiedTickets.length}</strong>):</p><p>${unclassifiedTktsStr}</p>` : ""}`;
  }

  // Generate Comprehensive Excluded Segment (Retained for audit/exports)
  const excludedSegment = buildExcludedAuditSegment(
    allSkippedTickets,
    "Excluded Tickets – Excluded from NAMO Cancellation"
  );
  const excludedSegmentText = excludedSegment.text;
  const excludedSegmentHtml = excludedSegment.html;

  // Full templates - total represents all records analyzed in Step 3 across all batches
  const total = records.length;
  const eligibleCount = namoCancellationTickets.length;
  const totalExcluded = allSkippedTickets.length;

  let namoMailOutputText = "";
  let namoMailOutputHtml = "";
  let namoPostOutputText = "";
  let namoPostOutputHtml = "";

  if (records.length > 0) {
    if (totalExcluded === 0) {
      namoMailOutputText = `Dear Team,\n\nCancellation has been done successfully for NAMO tickets.\n\nTotal Tickets: ${total}\nCancelled (NAMO): ${eligibleCount}`;
      namoMailOutputHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully for NAMO tickets.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${total}<br>Cancelled (NAMO): ${eligibleCount}</p></div>`;
      namoPostOutputText = `@taguser \nCancellation has been done successfully for NAMO tickets.\n\nTotal Tickets: ${total}\nCancelled (NAMO): ${eligibleCount}`;
      namoPostOutputHtml = `<p>@taguser </p><p>Cancellation has been done successfully for NAMO tickets.</p><br><p>Total Tickets: ${total}<br>Cancelled (NAMO): ${eligibleCount}</p>`;
    } else {
      const summaryRows: SummaryCountRow[] = [];
      if (nonAutoPmsTickets.length > 0) summaryRows.push({ label: "Total Non-PMS Tickets", count: nonAutoPmsTickets.length });
      if (nonNamoTickets.length > 0) summaryRows.push({ label: "Total Non-NAMO PMS Tickets", count: nonNamoTickets.length, indent: true });
      if (eligibleCount > 0) summaryRows.push({ label: "Cancelled (NAMO)", count: eligibleCount, boldLabel: true });
      if (approvalPendingTickets.length > 0) summaryRows.push({ label: "Approval Pending", count: approvalPendingTickets.length, boldLabel: true });
      if (mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: mrCreatedTickets.length });
      if (parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: parentWorkOrderTickets.length });
      if (canceledTickets.length > 0) summaryRows.push({ label: "Already Canceled", count: canceledTickets.length });
      if (completedTickets.length > 0) summaryRows.push({ label: "Already Completed", count: completedTickets.length });
      if (unclassifiedTickets.length > 0) summaryRows.push({ label: "Blank / Unknown Account Group", count: unclassifiedTickets.length });

      const approvalSection =
        nonNamoTickets.length > 0
          ? buildApprovalRequirementSection({
              sectionNumber: 2,
              groupLabel: "NON-NAMO",
              approvals: ["RM Approval"],
              tickets: nonNamoTickets.map((t) => t.ticket),
              requiredApprovalSummary: "RM Approval",
            })
          : undefined;

      const exceptionSections: MailSectionItem[] = [];
      if (approvalPendingTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Approval Pending Tickets (Total: ${approvalPendingTickets.length})`,
            subtitle: "Approval is pending against the following ticket(s):",
            tickets: approvalPendingTickets.map((t) => t.ticket),
            statusValue: "Approval Pending",
          })
        );
      }
      if (mrCreatedTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Material Request (MR) Created Tickets (Total: ${mrCreatedTickets.length})`,
            subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
            tickets: mrCreatedTickets.map((t) => t.ticket),
            statusValue: "MR Raised",
          })
        );
      }
      if (parentWorkOrderTickets.length > 0) {
        exceptionSections.push(buildParentLinkedExceptionSection(parentWorkOrderTickets));
      }
      if (unclassifiedTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Unverified / Blank Group Tickets (Total: ${unclassifiedTickets.length})`,
            subtitle: "The following ticket(s) have a blank or unknown account group and cannot be processed until verified:",
            tickets: unclassifiedTickets.map((t) => t.ticket),
            statusValue: "Unverified / Blank Group",
          })
        );
      }
      if (nonAutoPmsTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Non-PMS Tickets (Total: ${nonAutoPmsTickets.length})`,
            subtitle: "The following ticket(s) do not start with 'A' and are excluded from NAMO cancellation:",
            tickets: nonAutoPmsTickets,
            ticketHeader: "Ticket Number",
            statusValue: "Non-PMS Ticket",
          })
        );
      }

      const assembled = assembleCancellationOutputs({
        mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: ${total} tickets).`,
        mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        postIntroText: `Cancellation has been processed for NAMO tickets (Total: ${total} tickets).`,
        postIntroHtml: `Cancellation has been processed for NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        summaryRows,
        totalRow: { label: "Total Tickets Processed", count: total },
        postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
        approvalSection,
        exceptionSections,
      });

      namoMailOutputText = assembled.mailText;
      namoMailOutputHtml = assembled.mailHtml;
      namoPostOutputText = assembled.postText;
      namoPostOutputHtml = assembled.postHtml;
    }
  }

  return {
    allAutoPmsTickets,
    namoCancellationTickets,
    nonNamoTickets,
    parentWorkOrderTickets,
    completedOrCanceledTickets,
    canceledTickets,
    completedTickets,
    unclassifiedTickets,
    approvalPendingTickets,
    mrCreatedTickets,
    nonAutoPmsTickets,
    allRecords: records,
    allSkippedTickets,
    nonNamoMailSegmentText,
    nonNamoMailSegmentHtml,
    nonNamoPostSegmentText,
    nonNamoPostSegmentHtml,
    excludedSegmentText,
    excludedSegmentHtml,
    namoMailOutputText,
    namoMailOutputHtml,
    namoPostOutputText,
    namoPostOutputHtml,
  };
}

// =============================================================================
// ALGO 3 – NON-NAMO Page Auto PMS Cancellation Filtering & Output Logic
// =============================================================================

export interface NonNamoTicketItem {
  ticket: string; // Complete ticket number (e.g. A123456)
  id?: string; // Salesforce Id (e.g. 0WONy000008eHgfOAE)
  accountGroupName: string; // Raw or normalized Account Group Name (e.g. "NON-NAMO", "NAMO")
  accountGroupCategory: NamoAccountGroupCategory;
  accountName: string; // Account/Customer Name (e.g. "ABC Enterprises")
  isEligibleForCancellation: boolean;
  status?: string;
  fgr?: string;
  isAutoPms: boolean;
  parentWorkOrderId?: string;
  parentTicket?: string;
  isChild?: boolean;
  skipReason?: string;
  isApprovalSent?: boolean;
  isMrCreated?: boolean;
  isLocked?: boolean;
}

export interface NonNamoAlgo3Result {
  allAutoPmsTickets: string[]; // Collection A: ALL_AUTO_PMS_TICKETS
  nonNamoCancellationTickets: NonNamoTicketItem[]; // Collection B: NON_NAMO_CANCELLATION_TICKETS (eligible for NON-NAMO cancellation)
  namoTickets: NonNamoTicketItem[]; // Collection C: NAMO_TICKETS (excluded: starts with A but Group is NAMO - Condition 2)
  parentWorkOrderTickets: NonNamoTicketItem[]; // Excluded: ParentWorkOrderId is present (Condition 3)
  completedOrCanceledTickets: NonNamoTicketItem[]; // Excluded: Status is in ('Completed','Canceled') (Condition 3)
  canceledTickets?: NonNamoTicketItem[]; // Excluded: Status is Canceled / Cancelled
  completedTickets?: NonNamoTicketItem[]; // Excluded: Status is Completed / Closed / Resolved
  unclassifiedTickets: NonNamoTicketItem[]; // Blank / Unknown Account Group Type (unverified)
  approvalPendingTickets: NonNamoTicketItem[]; // Excluded: Approval Pending / Locked in Salesforce
  mrCreatedTickets: NonNamoTicketItem[]; // Excluded: MR Raised / Material Request Created
  nonAutoPmsTickets: string[]; // Any tickets not starting with A (Condition 1)
  allRecords: NonNamoTicketItem[];
  allSkippedTickets: NonNamoTicketItem[]; // Combined list of all excluded/skipped tickets with reasons
  namoMailSegmentText: string;
  namoMailSegmentHtml: string;
  namoPostSegmentText: string;
  namoPostSegmentHtml: string;
  excludedSegmentText: string;
  excludedSegmentHtml: string;
  nonNamoMailOutputText: string;
  nonNamoMailOutputHtml: string;
  nonNamoPostOutputText: string;
  nonNamoPostOutputHtml: string;
}

/**
 * ALGO 3: Process Step 3 input for NON-NAMO cancellation page
 * Exact reverse of NAMO:
 * - NON-NAMO tickets are ELIGIBLE for cancellation
 * - NAMO tickets are EXCLUDED from cancellation (retained for Mail and Post outputs)
 * - Blank / Unknown tickets are unclassified (held for verification)
 */
export function processAlgo3NonNamoClassification(
  input: string,
  fallbackTickets: string[] = []
): NonNamoAlgo3Result {
  if (!input || !input.trim()) {
    return {
      allAutoPmsTickets: [],
      nonNamoCancellationTickets: [],
      namoTickets: [],
      parentWorkOrderTickets: [],
      completedOrCanceledTickets: [],
      canceledTickets: [],
      completedTickets: [],
      unclassifiedTickets: [],
      approvalPendingTickets: [],
      mrCreatedTickets: [],
      nonAutoPmsTickets: [],
      allRecords: [],
      allSkippedTickets: [],
      namoMailSegmentText: "",
      namoMailSegmentHtml: "",
      namoPostSegmentText: "",
      namoPostSegmentHtml: "",
      excludedSegmentText: "",
      excludedSegmentHtml: "",
      nonNamoMailOutputText: "",
      nonNamoMailOutputHtml: "",
      nonNamoPostOutputText: "",
      nonNamoPostOutputHtml: "",
    };
  }

  const lines = input.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  let ticketCol = -1;
  let groupCol = -1;
  let accountNameCol = -1;
  let idCol = -1;
  let statusCol = -1;
  let fgrCol = -1;
  let parentWorkOrderIdCol = -1;
  let parentTicketCol = -1;
  let isApprovalCol = -1;
  let isMrCol = -1;

  const records: NonNamoTicketItem[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Check if markdown table divider line (|---|---|)
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line)) {
      continue;
    }

    let rawTokens: string[] = [];
    if (line.includes("\t")) {
      rawTokens = line.split("\t").map(cleanCell);
    } else if (line.includes("|")) {
      rawTokens = line
        .split("|")
        .map(cleanCell)
        .filter((tok, idx, arr) => {
          if ((idx === 0 || idx === arr.length - 1) && !tok) return false;
          return true;
        });
    } else if (line.includes('","') || (line.startsWith('"') && line.includes(','))) {
      rawTokens = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(cleanCell);
    } else {
      rawTokens = line.split(/[\t,]+/).map(cleanCell).filter(Boolean);
    }

    const lowerTokens = rawTokens.map((t) => t.toLowerCase().replace(/[^a-z0-9_.]/g, ""));

    // Check if header row (must not contain live ticket numbers or record IDs)
    const hasDataRecord = lowerTokens.some(
      (t) =>
        /^[a-z]\d{6,}$/i.test(t) ||
        /^0wo[a-z0-9]{12,15}$/i.test(t) ||
        /^02i[a-z0-9]{12,15}$/i.test(t)
    );

    const isHeader =
      !hasDataRecord &&
      lowerTokens.some(
        (t) =>
          t === "ticket_number_read_only__c" ||
          t === "parentworkorderid" ||
          t === "parentworkorder" ||
          t === "is_approval_sent__c" ||
          t === "is_mr_created__c" ||
          t === "account.group__c" ||
          t.includes("fgr") ||
          t === "status" ||
          t === "workorder.status" ||
          t === "ticket" ||
          t === "casenumber"
      );

    if (isHeader) {
      if (ticketCol === -1) {
        lowerTokens.forEach((token, idx) => {
          if (
            token.includes("parentworkorder.ticket") ||
            (token.includes("ticket") && token.includes("parent"))
          ) {
            parentTicketCol = idx;
          } else if (
            token === "parentworkorderid" ||
            (token.includes("parent") && (token.includes("id") || token.includes("workorder"))) &&
            !token.includes("ticket")
          ) {
            parentWorkOrderIdCol = idx;
          } else if (
            token === "ticket_number_read_only__c" ||
            ((token.includes("ticket") || token.includes("casenumber") || token === "number") && !token.includes("parent"))
          ) {
            if (ticketCol === -1 || token === "ticket_number_read_only__c") {
              ticketCol = idx;
            }
          } else if (token.includes("group") || token === "account.group__c") {
            groupCol = idx;
          } else if (token.includes("fgr") || token.includes("crbf")) {
            fgrCol = idx;
          } else if (
            (token.includes("account") || token.includes("customer")) &&
            !token.includes("group") &&
            !token.includes("id")
          ) {
            accountNameCol = idx;
          } else if (
            token === "id" ||
            (token.endsWith(".id") && !token.includes("parent")) ||
            token === "workorderid"
          ) {
            if (idCol === -1) idCol = idx;
          } else if (
            (token === "status" || token === "workorder.status" || token === "status__c") &&
            !token.includes("fgr") &&
            !token.includes("crbf") &&
            !token.includes("approval")
          ) {
            statusCol = idx;
          } else if (
            token === "is_approval_sent__c" ||
            token === "is_approval_send_c" ||
            token === "is_approval_sent" ||
            token === "is_approval_send" ||
            token.includes("approval_sent") ||
            token.includes("approval_send") ||
            token.includes("is_approval")
          ) {
            isApprovalCol = idx;
          } else if (
            token === "is_mr_created__c" ||
            token === "is_mr_created" ||
            token.includes("mr_created") ||
            token.includes("is_mr")
          ) {
            isMrCol = idx;
          }
        });
      }
      continue;
    }

    let ticket = "";
    let rawGroup = "";
    let accountName = "";
    let sfId = "";
    let status = "";
    let fgr = "";
    let parentWorkOrderId = "";
    let parentTicket = "";
    let isApprovalSent = false;
    let isMrCreated = false;

    if (ticketCol !== -1 && rawTokens[ticketCol]) {
      ticket = cleanTicketToken(rawTokens[ticketCol]);
      if (groupCol !== -1 && rawTokens[groupCol]) rawGroup = rawTokens[groupCol] || "";
      if (accountNameCol !== -1 && rawTokens[accountNameCol]) accountName = rawTokens[accountNameCol] || "";
      if (idCol !== -1 && rawTokens[idCol]) sfId = rawTokens[idCol] || "";
      if (fgrCol !== -1 && rawTokens[fgrCol]) fgr = rawTokens[fgrCol] || "";
      if (statusCol !== -1 && rawTokens[statusCol]) status = rawTokens[statusCol] || "";
      if (parentWorkOrderIdCol !== -1 && rawTokens[parentWorkOrderIdCol]) parentWorkOrderId = rawTokens[parentWorkOrderIdCol] || "";
      if (parentTicketCol !== -1 && rawTokens[parentTicketCol]) parentTicket = rawTokens[parentTicketCol] || "";
      if (isApprovalCol !== -1 && rawTokens[isApprovalCol]) {
        const v = (rawTokens[isApprovalCol] || "").toLowerCase().trim();
        isApprovalSent = v === "true" || v === "1" || v === "yes";
      }
      if (isMrCol !== -1 && rawTokens[isMrCol]) {
        const v = (rawTokens[isMrCol] || "").toLowerCase().trim();
        isMrCreated = v === "true" || v === "1" || v === "yes";
      }
    } else {
      // Headerless fallback
      // 1. Detect Asset ID (02i...) index if present in rawTokens
      let assetIdx = -1;
      for (let idx = 0; idx < rawTokens.length; idx++) {
        const rawTok = rawTokens[idx] || "";
        const cleanId = rawTok.replace(/['"]/g, "").trim();
        if (cleanId.toUpperCase().startsWith("02I") && SF_ID_REGEX.test(cleanId)) {
          assetIdx = idx;
          break;
        }
      }

      // In standard SOQL: ..., Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status, ParentWorkOrder...
      // The token directly after AssetId is the WorkOrder Status!
      // The token directly before AssetId is FGR_Approved_Reject_For_CRBF__c!
      if (assetIdx !== -1) {
        if (assetIdx + 1 < rawTokens.length) {
          const candStatus = (rawTokens[assetIdx + 1] || "").trim();
          if (candStatus && !candStatus.toUpperCase().startsWith("02I") && !candStatus.toUpperCase().startsWith("0WO")) {
            status = candStatus;
          }
        }
        if (assetIdx - 1 >= 0) {
          fgr = (rawTokens[assetIdx - 1] || "").trim();
        }
      }

      for (let tIdx = 0; tIdx < rawTokens.length; tIdx++) {
        // Skip tokens already consumed by AssetId, FGR, or Status from AssetId position
        if (assetIdx !== -1 && (tIdx === assetIdx || tIdx === assetIdx - 1 || tIdx === assetIdx + 1)) {
          continue;
        }

        const token = rawTokens[tIdx] || "";
        const ct = cleanTicketToken(token);
        const upper = token.trim().toUpperCase();

        // 1. Ticket Token Detection (must not contain spaces, must contain digits)
        const hasSpaces = /\s/.test(token.trim());
        const hasDigits = /\d/.test(token);

        if (
          !hasSpaces &&
          hasDigits &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) ||
            /^BLK\d+$/i.test(ct) ||
            (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
            parentTicket = ct;
          }
        } else if (!hasSpaces && hasDigits && upper.startsWith("BLK") && upper.length >= 5) {
          if (!ticket) {
            ticket = ct;
          } else {
            parentTicket = ct;
          }
        } else if (SF_ID_REGEX.test(token.replace(/['"]/g, "").trim())) {
          const cleanId = token.replace(/['"]/g, "").trim();
          const cleanIdUpper = cleanId.toUpperCase();
          if (cleanIdUpper.startsWith("02I")) {
            // Asset ID (02i...) - ignore for WorkOrder ID and ParentWorkOrderId
            continue;
          } else if (cleanIdUpper.startsWith("0WO")) {
            if (!sfId) {
              sfId = cleanId;
            } else if (!parentWorkOrderId) {
              parentWorkOrderId = cleanId;
            }
          } else {
            if (!sfId) {
              sfId = cleanId;
            } else if (!parentWorkOrderId) {
              parentWorkOrderId = cleanId;
            }
          }
        } else {
          if (
            upper === "NAMO" ||
            upper === "NON NAMO" ||
            upper === "NON-NAMO" ||
            upper === "NONNAMO" ||
            upper.startsWith("NAMO") ||
            upper.startsWith("NON ") ||
            upper.startsWith("NON-") ||
            upper.startsWith("NON_")
          ) {
            if (!rawGroup) rawGroup = token.trim();
          } else if (
            upper === "ACCEPTED" ||
            upper === "CANCELED" ||
            upper === "CANCELLED" ||
            upper === "COMPLETED" ||
            upper === "CLOSED" ||
            upper === "OPEN" ||
            upper === "NEW" ||
            upper === "IN PROGRESS" ||
            upper === "ON HOLD" ||
            upper === "PENDING" ||
            upper === "BUNDLED" ||
            upper === "CANCELLATION REQUESTED" ||
            upper === "CANCEL REQUESTED" ||
            upper === "AUTO-COMPLETED" ||
            upper === "AUTO COMPLETED" ||
            upper === "RESOLVED"
          ) {
            if (!status) status = token.trim();
          } else if (
            upper !== "FALSE" &&
            upper !== "TRUE" &&
            upper !== "NULL" &&
            upper !== "UNDEFINED" &&
            upper !== "[WORKORDER]" &&
            upper !== "_" &&
            upper !== "-" &&
            upper !== "—" &&
            upper !== "–" &&
            upper !== "WORKORDER" &&
            upper !== "N/A" &&
            upper !== "NA" &&
            upper !== "NONE" &&
            !SF_ID_REGEX.test(token.trim().replace(/['"]/g, "")) &&
            !/^[A-Z0-9]{8,}$/i.test(token.trim())
          ) {
            if (!accountName && token.trim().length > 1) {
              accountName = token.trim();
            }
          }
        }
      }

      // Space-separated line fallback
      if (!ticket && line.trim()) {
        const spaceParts = line.trim().split(/\s+/);
        for (let sp = 0; sp < spaceParts.length; sp++) {
          const part = spaceParts[sp];
          const ct = cleanTicketToken(part);
          if (/^[A-Za-z]\d{6,}$/i.test(ct) || ct.length >= 7) {
            ticket = ct;
            const remaining = spaceParts.slice(sp + 1);
            if (remaining.length > 0 && remaining[0]) {
              const r0 = remaining[0].toUpperCase();
              if (r0 === "NAMO" || r0 === "NON" || r0.startsWith("NON-") || r0.startsWith("NON_")) {
                if (r0 === "NON" && remaining.length > 1 && remaining[1]?.toUpperCase() === "NAMO") {
                  rawGroup = "NON-NAMO";
                  accountName = remaining.slice(2).join(" ");
                } else {
                  rawGroup = remaining[0];
                  accountName = remaining.slice(1).join(" ");
                }
              } else {
                accountName = remaining.join(" ");
              }
            }
            break;
          }
        }
      }
    }

    if (!ticket) continue;
    if (seenTickets.has(ticket)) continue;
    seenTickets.add(ticket);

    // Smart heuristic check for Parent WorkOrder (checks parentWorkOrderId and parentTicket, handling dummy nulls)
    const parentCheck = isParentWorkOrderPresent(parentWorkOrderId, parentTicket);

    // Smart heuristic check for Status (checks completed, canceled, closed, etc., while preserving cancellation requested)
    const statusCheck = isStatusCompletedOrCanceled(status);

    // Condition 1: Must be PMS ticket starting with 'A'
    const isAutoPms = ticket.toUpperCase().startsWith("A");

    // Condition 2: Group classification
    const { category, normalizedGroup } = classifyNamoAccountGroup(rawGroup);

    // Determine eligibility and skip reason
    let isEligible = false;
    let skipReason: string | undefined = undefined;

    const isLocked =
      isEntityLockedError(status) ||
      isEntityLockedError(line) ||
      rawTokens.some(isEntityLockedError) ||
      isApprovalSent;

    if (isLocked || isApprovalSent) {
      isEligible = false;
      skipReason = "Approval Pending (Record Locked in Salesforce)";
    } else if (isMrCreated) {
      isEligible = false;
      skipReason = "MR Raised (Material Request Created / Is_MR_Created is true)";
    } else if (statusCheck.isCompletedOrCanceled) {
      // Prioritize terminal status check so already canceled/completed tickets are accurately classified
      isEligible = false;
      skipReason = statusCheck.isCanceled
        ? `Status is '${statusCheck.cleanStatus}' (Already Canceled)`
        : `Status is '${statusCheck.cleanStatus}' (Already Completed)`;
    } else if (!isAutoPms) {
      // Condition 1: Skip non-A tickets (B, C, I, X, D, S, etc.)
      isEligible = false;
      skipReason = `Non-PMS ticket (Starts with '${ticket.charAt(0) || "?"}' instead of 'A')`;
    } else if (parentCheck.hasParent) {
      // Condition 3: ParentWorkOrderId or Parent Ticket is present -> Skip even if group is NON-NAMO
      isEligible = false;
      skipReason = `Parent WorkOrder present (${parentCheck.parentIdentifier || parentWorkOrderId || parentTicket})`;
    } else if (category === "NAMO") {
      // Condition 2: Start with A but group is NAMO -> Skip
      isEligible = false;
      skipReason = "NAMO Group (Excluded from NON-NAMO cancellation)";
    } else if (category === "UNCLASSIFIED") {
      // Blank / Unknown group -> Hold for verification (never default to NON-NAMO)
      isEligible = false;
      skipReason = "Blank / Unknown Account Group (Unverified)";
    } else {
      // All conditions satisfied: Starts with A, NON-NAMO, ParentWorkOrderId is null, Status active
      isEligible = true;
    }

    // Zero-Tolerance Safety Guard: Under no circumstances allow cancellation if any condition fails
    if (
      !isAutoPms ||
      category !== "NON-NAMO" ||
      parentCheck.hasParent ||
      statusCheck.isCompletedOrCanceled ||
      isLocked ||
      isApprovalSent ||
      isMrCreated
    ) {
      isEligible = false;
    }

    records.push({
      ticket,
      id: sfId || undefined,
      accountGroupName: rawGroup.trim() || normalizedGroup,
      accountGroupCategory: category,
      accountName: sanitizeAccountName(accountName),
      status: status || undefined,
      fgr: fgr || undefined,
      parentWorkOrderId: parentCheck.hasParent ? (parentCheck.parentIdentifier || parentWorkOrderId || undefined) : undefined,
      parentTicket: parentTicket || undefined,
      isChild: parentCheck.hasParent,
      isEligibleForCancellation: isEligible,
      isAutoPms,
      skipReason,
      isApprovalSent: isApprovalSent || isLocked,
      isMrCreated,
      isLocked,
    });
  }

  // Collections per NON-NAMO specifications
  const allAutoPmsTickets = records.filter((r) => r.isAutoPms).map((r) => r.ticket);
  const nonNamoCancellationTickets = records.filter((r) => r.isEligibleForCancellation);
  const namoTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      (r.skipReason?.includes("NAMO Group") ||
        (r.isAutoPms &&
          r.accountGroupCategory === "NAMO" &&
          !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled &&
          !r.isMrCreated &&
          !r.isLocked &&
          !r.isApprovalSent &&
          !r.isChild))
  );
  const parentWorkOrderTickets = records.filter(
    (r) => !r.isEligibleForCancellation && r.isChild
  );
  const completedOrCanceledTickets = records.filter(
    (r) => !r.isEligibleForCancellation && isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled
  );
  const canceledTickets = completedOrCanceledTickets.filter((r) => isStatusCanceled(r.status));
  const completedTickets = completedOrCanceledTickets.filter((r) => !isStatusCanceled(r.status));
  const unclassifiedTickets = records.filter(
    (r) => !r.isEligibleForCancellation && r.accountGroupCategory === "UNCLASSIFIED"
  );
  const approvalPendingTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      (r.isApprovalSent || r.isLocked || r.skipReason?.includes("Approval Pending"))
  );
  const mrCreatedTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      (r.isMrCreated || r.skipReason?.includes("MR Raised"))
  );
  const nonAutoPmsTickets = records.filter((r) => !r.isAutoPms).map((r) => r.ticket);
  const allSkippedTickets = records.filter((r) => !r.isEligibleForCancellation);

  // Generate NAMO output segments for backwards compatibility
  let namoMailSegmentText = "";
  let namoMailSegmentHtml = "";
  let namoPostSegmentText = "";
  let namoPostSegmentHtml = "";

  if (namoTickets.length > 0) {
    const namoSegmentCols: MailTableColumn<NonNamoTicketItem>[] = [
      { header: "Ticket Number", mono: true, value: (r) => r.ticket },
      { header: "Account Name", value: (r) => r.accountName },
      { header: "Account Group Type", bold: true, value: (r) => r.accountGroupName || "NAMO" },
    ];
    namoMailSegmentText = `NAMO Tickets – Excluded from NON-NAMO Cancellation\n\n${renderMarkdownDataTable(namoTickets, namoSegmentCols)}`;
    namoMailSegmentHtml = `<p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">NAMO Tickets – Excluded from NON-NAMO Cancellation</p>${renderMailDataTable(namoTickets, namoSegmentCols, { maxWidth: 650, cellPadding: "6px 10px" })}`;

    const postLines: string[] = [];
    postLines.push("NAMO Tickets – Excluded from NON-NAMO Cancellation:");
    for (const r of namoTickets) {
      postLines.push(`• ${r.ticket} | ${r.accountName} | ${r.accountGroupName || "NAMO"}`);
    }
    namoPostSegmentText = postLines.join("\n");
    namoPostSegmentHtml = `<p><b>NAMO Tickets – Excluded from NON-NAMO Cancellation:</b><br>${postLines
      .slice(1)
      .map(escapeMailHtml)
      .join("<br>")}</p>`;
  }

  // Generate Comprehensive Excluded Segment (Retained for audit/exports)
  const excludedSegment = buildExcludedAuditSegment(
    allSkippedTickets,
    "Excluded Tickets – Excluded from NON-NAMO Cancellation"
  );
  const excludedSegmentText = excludedSegment.text;
  const excludedSegmentHtml = excludedSegment.html;

  // Full templates - total represents all records analyzed in Step 3 across all batches
  const total = records.length;
  const eligibleCount = nonNamoCancellationTickets.length;
  const totalExcluded = allSkippedTickets.length;

  let nonNamoMailOutputText = "";
  let nonNamoMailOutputHtml = "";
  let nonNamoPostOutputText = "";
  let nonNamoPostOutputHtml = "";

  if (records.length > 0) {
    if (totalExcluded === 0) {
      nonNamoMailOutputText = `Dear Team,\n\nCancellation has been done successfully for NON-NAMO tickets.\n\nTotal Tickets: ${total}\nCancelled (NON-NAMO): ${eligibleCount}`;
      nonNamoMailOutputHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully for NON-NAMO tickets.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${total}<br>Cancelled (NON-NAMO): ${eligibleCount}</p></div>`;
      nonNamoPostOutputText = `@taguser \nCancellation has been done successfully for NON-NAMO tickets.\n\nTotal Tickets: ${total}\nCancelled (NON-NAMO): ${eligibleCount}`;
      nonNamoPostOutputHtml = `<p>@taguser </p><p>Cancellation has been done successfully for NON-NAMO tickets.</p><br><p>Total Tickets: ${total}<br>Cancelled (NON-NAMO): ${eligibleCount}</p>`;
    } else {
      const summaryRows: SummaryCountRow[] = [];
      if (nonAutoPmsTickets.length > 0) summaryRows.push({ label: "Total Non-PMS Tickets", count: nonAutoPmsTickets.length });
      if (namoTickets.length > 0) summaryRows.push({ label: "Total NAMO PMS Tickets", count: namoTickets.length, indent: true });
      if (eligibleCount > 0) summaryRows.push({ label: "Cancelled (NON-NAMO)", count: eligibleCount, boldLabel: true });
      if (approvalPendingTickets.length > 0) summaryRows.push({ label: "Approval Pending", count: approvalPendingTickets.length, boldLabel: true });
      if (mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: mrCreatedTickets.length });
      if (parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: parentWorkOrderTickets.length });
      if (canceledTickets.length > 0) summaryRows.push({ label: "Already Canceled", count: canceledTickets.length });
      if (completedTickets.length > 0) summaryRows.push({ label: "Already Completed", count: completedTickets.length });
      if (unclassifiedTickets.length > 0) summaryRows.push({ label: "Blank / Unknown Account Group", count: unclassifiedTickets.length });

      const approvalSection =
        namoTickets.length > 0
          ? buildApprovalRequirementSection({
              sectionNumber: 2,
              groupLabel: "NAMO",
              approvals: [
                "RM Approval",
                "Approval from either Vishal Sir (CPSD) or Suraj Sir (UCPG)",
              ],
              tickets: namoTickets.map((t) => t.ticket),
              requiredApprovalSummary: "RM & Vishal Sir / Suraj Sir Approval",
            })
          : undefined;

      const exceptionSections: MailSectionItem[] = [];
      if (approvalPendingTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Approval Pending Tickets (Total: ${approvalPendingTickets.length})`,
            subtitle: "Approval is pending against the following ticket(s):",
            tickets: approvalPendingTickets.map((t) => t.ticket),
            statusValue: "Approval Pending",
          })
        );
      }
      if (mrCreatedTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Material Request (MR) Created Tickets (Total: ${mrCreatedTickets.length})`,
            subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
            tickets: mrCreatedTickets.map((t) => t.ticket),
            statusValue: "MR Raised",
          })
        );
      }
      if (parentWorkOrderTickets.length > 0) {
        exceptionSections.push(buildParentLinkedExceptionSection(parentWorkOrderTickets));
      }
      if (unclassifiedTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Unverified / Blank Group Tickets (Total: ${unclassifiedTickets.length})`,
            subtitle: "The following ticket(s) have a blank or unknown account group and cannot be processed until verified:",
            tickets: unclassifiedTickets.map((t) => t.ticket),
            statusValue: "Unverified / Blank Group",
          })
        );
      }
      if (nonAutoPmsTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Non-PMS Tickets (Total: ${nonAutoPmsTickets.length})`,
            subtitle: "The following ticket(s) do not start with 'A' and are excluded from NON-NAMO cancellation:",
            tickets: nonAutoPmsTickets,
            ticketHeader: "Ticket Number",
            statusValue: "Non-PMS Ticket",
          })
        );
      }

      const assembled = assembleCancellationOutputs({
        mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total: ${total} tickets).`,
        mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        postIntroText: `Cancellation has been processed for NON-NAMO tickets (Total: ${total} tickets).`,
        postIntroHtml: `Cancellation has been processed for NON-NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        summaryRows,
        totalRow: { label: "Total Tickets Processed", count: total },
        postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
        approvalSection,
        exceptionSections,
      });

      nonNamoMailOutputText = assembled.mailText;
      nonNamoMailOutputHtml = assembled.mailHtml;
      nonNamoPostOutputText = assembled.postText;
      nonNamoPostOutputHtml = assembled.postHtml;
    }
  }

  return {
    allAutoPmsTickets,
    nonNamoCancellationTickets,
    namoTickets,
    parentWorkOrderTickets,
    completedOrCanceledTickets,
    canceledTickets,
    completedTickets,
    unclassifiedTickets,
    approvalPendingTickets,
    mrCreatedTickets,
    nonAutoPmsTickets,
    allRecords: records,
    allSkippedTickets,
    namoMailSegmentText,
    namoMailSegmentHtml,
    namoPostSegmentText,
    namoPostSegmentHtml,
    excludedSegmentText,
    excludedSegmentHtml,
    nonNamoMailOutputText,
    nonNamoMailOutputHtml,
    nonNamoPostOutputText,
    nonNamoPostOutputHtml,
  };
}

// =============================================================================
// CCO CANCELLATION: NON-PMS Step 3 Classification & Segregation Logic
// =============================================================================

export interface CcoTicketItem {
  ticket: string; // Complete ticket number (e.g. B25031925463529)
  id?: string; // Salesforce Id (e.g. 0WONy000008eHgfOAE)
  accountGroupName?: string; // Raw or normalized Account Group Name (e.g. "CCO")
  accountGroupCategory?: NamoAccountGroupCategory;
  accountName?: string; // Account/Customer Name
  isEligibleForCancellation: boolean;
  status?: string;
  fgr?: string;
  isAutoPms: boolean;
  parentWorkOrderId?: string;
  parentTicket?: string;
  isChild?: boolean;
  skipReason?: string;
  isApprovalSent?: boolean;
  isMrCreated?: boolean;
  isLocked?: boolean;
}

export interface CcoAlgoResult {
  allTickets: string[]; // Master list of tickets
  ccoCancellationTickets: CcoTicketItem[]; // Eligible for CCO cancellation (Non-PMS, active, no parent, no lock, no MR)
  autoPmsTickets: CcoTicketItem[]; // Excluded: Starts with 'A' (Auto PMS)
  parentWorkOrderTickets: CcoTicketItem[]; // Excluded: ParentWorkOrderId is present (Child WOs)
  completedOrCanceledTickets: CcoTicketItem[]; // Excluded: Status in Completed / Canceled / Closed
  canceledTickets?: CcoTicketItem[]; // Excluded: Status is Canceled / Cancelled
  completedTickets?: CcoTicketItem[]; // Excluded: Status is Completed / Closed / Resolved
  approvalPendingTickets: CcoTicketItem[]; // Excluded: Approval Pending / Locked in Salesforce
  mrCreatedTickets: CcoTicketItem[]; // Excluded: Material Request Created
  allRecords: CcoTicketItem[]; // All parsed records
  allSkippedTickets: CcoTicketItem[]; // All skipped / excluded records
  ccoMailOutputText: string;
  ccoMailOutputHtml: string;
  ccoPostOutputText: string;
  ccoPostOutputHtml: string;
  excludedSegmentText: string;
  excludedSegmentHtml: string;
}

/**
 * CCO CANCELLATION: Process Step 3 input for CCO cancellation page
 * Query:
 * SELECT Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c, Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status
 * FROM WorkOrder
 * WHERE Ticket_Number_Read_Only__c IN (...)
 *
 * Rules:
 * - CCO is for NON-PMS tickets (prefixes like B, C, D, S, I, X, etc.)
 * - Auto PMS tickets (starting with 'A') are excluded from CCO cancellation
 * - Child work orders with ParentWorkOrderId present are excluded
 * - Terminal statuses (Completed, Canceled, Closed) are excluded
 * - Approval pending / locked records (ENTITY_IS_LOCKED or Is_Approval_Sent__c) are excluded
 * - Material requests (Is_MR_Created__c) are excluded
 */
export function processAlgo1CcoStep3Classification(
  input: string,
  fallbackTickets: string[] = []
): CcoAlgoResult {
  if (!input || !input.trim()) {
    return {
      allTickets: [],
      ccoCancellationTickets: [],
      autoPmsTickets: [],
      parentWorkOrderTickets: [],
      completedOrCanceledTickets: [],
      canceledTickets: [],
      completedTickets: [],
      approvalPendingTickets: [],
      mrCreatedTickets: [],
      allRecords: [],
      allSkippedTickets: [],
      ccoMailOutputText: "",
      ccoMailOutputHtml: "",
      ccoPostOutputText: "",
      ccoPostOutputHtml: "",
      excludedSegmentText: "",
      excludedSegmentHtml: "",
    };
  }

  const lines = input.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  let ticketCol = -1;
  let groupCol = -1;
  let accountNameCol = -1;
  let idCol = -1;
  let statusCol = -1;
  let fgrCol = -1;
  let parentWorkOrderIdCol = -1;
  let parentTicketCol = -1;
  let isApprovalCol = -1;
  let isMrCol = -1;

  const records: CcoTicketItem[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Check if markdown table divider line (|---|---|)
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line)) {
      continue;
    }

    let rawTokens: string[] = [];
    if (line.includes("\t")) {
      rawTokens = line.split("\t").map(cleanCell);
    } else if (line.includes("|")) {
      rawTokens = line
        .split("|")
        .map(cleanCell)
        .filter((tok, idx, arr) => {
          if ((idx === 0 || idx === arr.length - 1) && !tok) return false;
          return true;
        });
    } else if (line.includes('","') || (line.startsWith('"') && line.includes(','))) {
      rawTokens = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(cleanCell);
    } else {
      rawTokens = line.split(/[\t,]+/).map(cleanCell).filter(Boolean);
    }

    const lowerTokens = rawTokens.map((t) => t.toLowerCase().replace(/[^a-z0-9_.]/g, ""));

    // Check if header row
    const hasDataRecord = lowerTokens.some(
      (t) =>
        /^[a-z]\d{6,}$/i.test(t) ||
        /^0wo[a-z0-9]{12,15}$/i.test(t) ||
        /^02i[a-z0-9]{12,15}$/i.test(t)
    );

    const isHeader =
      !hasDataRecord &&
      lowerTokens.some(
        (t) =>
          t === "ticket_number_read_only__c" ||
          t === "parentworkorderid" ||
          t === "parentworkorder" ||
          t === "is_approval_sent__c" ||
          t === "is_mr_created__c" ||
          t === "account.group__c" ||
          t.includes("fgr") ||
          t === "status" ||
          t === "workorder.status" ||
          t === "ticket" ||
          t === "casenumber"
      );

    if (isHeader) {
      if (ticketCol === -1) {
        lowerTokens.forEach((token, idx) => {
          if (
            token.includes("parentworkorder.ticket") ||
            (token.includes("parent") && (token.includes("ticket") || token.includes("casenumber") || token.includes("number")))
          ) {
            parentTicketCol = idx;
          } else if (
            token === "parentworkorderid" ||
            ((token.includes("parent") && (token.includes("id") || token.includes("workorder"))) && !token.includes("ticket"))
          ) {
            parentWorkOrderIdCol = idx;
          } else if (
            token === "ticket_number_read_only__c" ||
            ((token.includes("ticket") || token.includes("casenumber") || token === "number") && !token.includes("parent"))
          ) {
            if (ticketCol === -1 || token === "ticket_number_read_only__c") {
              ticketCol = idx;
            }
          } else if (token.includes("group") || token === "account.group__c") {
            groupCol = idx;
          } else if (token.includes("fgr") || token.includes("crbf")) {
            fgrCol = idx;
          } else if (
            (token.includes("account") || token.includes("customer")) &&
            !token.includes("group") &&
            !token.includes("id")
          ) {
            accountNameCol = idx;
          } else if (
            token === "id" ||
            (token.endsWith(".id") && !token.includes("parent")) ||
            token === "workorderid"
          ) {
            if (idCol === -1) idCol = idx;
          } else if (
            (token === "status" || token === "workorder.status" || token === "status__c") &&
            !token.includes("fgr") &&
            !token.includes("crbf") &&
            !token.includes("approval")
          ) {
            statusCol = idx;
          } else if (
            token === "is_approval_sent__c" ||
            token === "is_approval_send_c" ||
            token === "is_approval_sent" ||
            token === "is_approval_send" ||
            token.includes("approval_sent") ||
            token.includes("approval_send") ||
            token.includes("is_approval")
          ) {
            isApprovalCol = idx;
          } else if (
            token === "is_mr_created__c" ||
            token === "is_mr_created" ||
            token.includes("mr_created") ||
            token.includes("is_mr")
          ) {
            isMrCol = idx;
          }
        });
      }
      continue;
    }

    let ticket = "";
    let rawGroup = "";
    let accountName = "";
    let sfId = "";
    let status = "";
    let fgr = "";
    let parentWorkOrderId = "";
    let parentTicket = "";
    let isApprovalSent = false;
    let isMrCreated = false;

    if (ticketCol !== -1 && rawTokens[ticketCol]) {
      ticket = cleanTicketToken(rawTokens[ticketCol]);
      if (groupCol !== -1 && rawTokens[groupCol]) rawGroup = rawTokens[groupCol] || "";
      if (accountNameCol !== -1 && rawTokens[accountNameCol]) accountName = rawTokens[accountNameCol] || "";
      if (idCol !== -1 && rawTokens[idCol]) sfId = rawTokens[idCol] || "";
      if (fgrCol !== -1 && rawTokens[fgrCol]) fgr = rawTokens[fgrCol] || "";
      if (statusCol !== -1 && rawTokens[statusCol]) status = rawTokens[statusCol] || "";
      if (parentWorkOrderIdCol !== -1 && rawTokens[parentWorkOrderIdCol]) parentWorkOrderId = rawTokens[parentWorkOrderIdCol] || "";
      if (parentTicketCol !== -1 && rawTokens[parentTicketCol]) parentTicket = rawTokens[parentTicketCol] || "";
      if (isApprovalCol !== -1 && rawTokens[isApprovalCol]) {
        const v = (rawTokens[isApprovalCol] || "").toLowerCase().trim();
        isApprovalSent = v === "true" || v === "1" || v === "yes";
      }
      if (isMrCol !== -1 && rawTokens[isMrCol]) {
        const v = (rawTokens[isMrCol] || "").toLowerCase().trim();
        isMrCreated = v === "true" || v === "1" || v === "yes";
      }
    } else {
      // Headerless fallback
      let assetIdx = -1;
      for (let idx = 0; idx < rawTokens.length; idx++) {
        const rawTok = rawTokens[idx] || "";
        const cleanId = rawTok.replace(/['"]/g, "").trim();
        if (cleanId.toUpperCase().startsWith("02I") && SF_ID_REGEX.test(cleanId)) {
          assetIdx = idx;
          break;
        }
      }

      if (assetIdx !== -1) {
        if (assetIdx + 1 < rawTokens.length) {
          const candStatus = (rawTokens[assetIdx + 1] || "").trim();
          if (candStatus && !candStatus.toUpperCase().startsWith("02I") && !candStatus.toUpperCase().startsWith("0WO")) {
            status = candStatus;
          }
        }
        if (assetIdx - 1 >= 0) {
          fgr = (rawTokens[assetIdx - 1] || "").trim();
        }
      }

      for (let tIdx = 0; tIdx < rawTokens.length; tIdx++) {
        if (assetIdx !== -1 && (tIdx === assetIdx || tIdx === assetIdx - 1 || tIdx === assetIdx + 1)) {
          continue;
        }

        const token = rawTokens[tIdx] || "";
        const ct = cleanTicketToken(token);
        const upper = token.trim().toUpperCase();

        const hasSpaces = /\s/.test(token.trim());
        const hasDigits = /\d/.test(token);

        if (
          !hasSpaces &&
          hasDigits &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) ||
            /^BLK\d+$/i.test(ct) ||
            (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
            parentTicket = ct;
          }
        } else if (!hasSpaces && hasDigits && upper.startsWith("BLK") && upper.length >= 5) {
          if (!ticket) {
            ticket = ct;
          } else {
            parentTicket = ct;
          }
        } else if (SF_ID_REGEX.test(token.replace(/['"]/g, "").trim())) {
          const cleanId = token.replace(/['"]/g, "").trim();
          const cleanIdUpper = cleanId.toUpperCase();
          if (cleanIdUpper.startsWith("02I")) {
            continue;
          } else if (cleanIdUpper.startsWith("0WO")) {
            if (!sfId) {
              sfId = cleanId;
            } else if (!parentWorkOrderId) {
              parentWorkOrderId = cleanId;
            }
          } else {
            if (!sfId) {
              sfId = cleanId;
            } else if (!parentWorkOrderId) {
              parentWorkOrderId = cleanId;
            }
          }
        } else {
          if (
            upper === "CCO" ||
            upper === "NAMO" ||
            upper === "NON NAMO" ||
            upper === "NON-NAMO" ||
            upper === "NONNAMO"
          ) {
            if (!rawGroup) rawGroup = token.trim();
          } else if (
            upper === "ACCEPTED" ||
            upper === "CANCELED" ||
            upper === "CANCELLED" ||
            upper === "COMPLETED" ||
            upper === "CLOSED" ||
            upper === "OPEN" ||
            upper === "NEW" ||
            upper === "IN PROGRESS" ||
            upper === "ON HOLD" ||
            upper === "PENDING" ||
            upper === "BUNDLED" ||
            upper === "CANCELLATION REQUESTED" ||
            upper === "CANCEL REQUESTED" ||
            upper === "AUTO-COMPLETED" ||
            upper === "AUTO COMPLETED" ||
            upper === "RESOLVED"
          ) {
            if (!status) status = token.trim();
          } else if (
            upper !== "FALSE" &&
            upper !== "TRUE" &&
            upper !== "NULL" &&
            upper !== "UNDEFINED" &&
            upper !== "[WORKORDER]" &&
            upper !== "_" &&
            upper !== "-" &&
            upper !== "—" &&
            upper !== "–" &&
            upper !== "WORKORDER" &&
            upper !== "N/A" &&
            upper !== "NA" &&
            upper !== "NONE" &&
            !SF_ID_REGEX.test(token.trim().replace(/['"]/g, "")) &&
            !/^[A-Z0-9]{8,}$/i.test(token.trim())
          ) {
            if (!accountName && token.trim().length > 1) {
              accountName = token.trim();
            }
          }
        }
      }

      if (!ticket && line.trim()) {
        const spaceParts = line.trim().split(/\s+/);
        for (let sp = 0; sp < spaceParts.length; sp++) {
          const part = spaceParts[sp];
          const ct = cleanTicketToken(part);
          if (/^[A-Za-z]\d{6,}$/i.test(ct) || ct.length >= 7) {
            ticket = ct;
            break;
          }
        }
      }
    }

    if (!ticket) continue;
    if (seenTickets.has(ticket)) continue;
    seenTickets.add(ticket);

    const parentCheck = isParentWorkOrderPresent(parentWorkOrderId, parentTicket);
    const statusCheck = isStatusCompletedOrCanceled(status);
    const isAutoPms = ticket.toUpperCase().startsWith("A");

    let isEligible = false;
    let skipReason: string | undefined = undefined;

    const isLocked =
      isEntityLockedError(status) ||
      isEntityLockedError(line) ||
      rawTokens.some(isEntityLockedError) ||
      isApprovalSent;

    if (isAutoPms) {
      isEligible = false;
      skipReason = "Auto PMS ticket (Excluded from CCO Cancellation - requires approval)";
    } else if (isLocked || isApprovalSent) {
      isEligible = false;
      skipReason = "Approval Pending (Record Locked in Salesforce)";
    } else if (isMrCreated) {
      isEligible = false;
      skipReason = "MR Raised (Material Request Created / Is_MR_Created is true)";
    } else if (parentCheck.hasParent) {
      isEligible = false;
      skipReason = `Parent WorkOrder present (${parentCheck.parentIdentifier || parentWorkOrderId || parentTicket})`;
    } else if (statusCheck.isCompletedOrCanceled) {
      isEligible = false;
      skipReason = statusCheck.isCanceled
        ? `Status is '${statusCheck.cleanStatus}' (Already Canceled)`
        : `Status is '${statusCheck.cleanStatus}' (Already Completed)`;
    } else {
      isEligible = true;
    }

    if (
      isAutoPms ||
      parentCheck.hasParent ||
      statusCheck.isCompletedOrCanceled ||
      isLocked ||
      isApprovalSent ||
      isMrCreated
    ) {
      isEligible = false;
    }

    const { category } = classifyNamoAccountGroup(rawGroup);

    records.push({
      ticket,
      id: sfId || undefined,
      accountGroupName: rawGroup.trim() || "CCO",
      accountGroupCategory: category,
      accountName: sanitizeAccountName(accountName),
      status: status || undefined,
      fgr: fgr || undefined,
      parentWorkOrderId: parentCheck.hasParent ? (parentCheck.parentIdentifier || parentWorkOrderId || undefined) : undefined,
      parentTicket: parentTicket || undefined,
      isChild: parentCheck.hasParent,
      isEligibleForCancellation: isEligible,
      isAutoPms,
      skipReason,
      isApprovalSent,
      isMrCreated,
      isLocked,
    });
  }

  const ccoCancellationTickets = records.filter((r) => r.isEligibleForCancellation);
  const autoPmsTickets = records.filter((r) => r.isAutoPms);
  const parentWorkOrderTickets = records.filter((r) => !r.isEligibleForCancellation && r.isChild);
  const completedOrCanceledTickets = records.filter(
    (r) => !r.isEligibleForCancellation && isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled
  );
  const canceledTickets = completedOrCanceledTickets.filter((r) => isStatusCanceled(r.status));
  const completedTickets = completedOrCanceledTickets.filter((r) => !isStatusCanceled(r.status));
  const approvalPendingTickets = records.filter(
    (r) => !r.isEligibleForCancellation && (r.isApprovalSent || r.isLocked || r.skipReason?.includes("Approval Pending"))
  );
  const mrCreatedTickets = records.filter((r) => !r.isEligibleForCancellation && r.isMrCreated);
  const allSkippedTickets = records.filter((r) => !r.isEligibleForCancellation);
  const allTickets = Array.from(new Set(records.map((r) => r.ticket)));

  // Output formatting
  const total = records.length;
  const totalReady = ccoCancellationTickets.length;
  const totalExcluded = allSkippedTickets.length;

  const excludedSegment = buildExcludedAuditSegment(
    allSkippedTickets,
    "Excluded Tickets – Excluded from CCO Cancellation"
  );
  const excludedSegmentText = excludedSegment.text;
  const excludedSegmentHtml = excludedSegment.html;

  let ccoMailOutputText = "";
  let ccoMailOutputHtml = "";
  let ccoPostOutputText = "";
  let ccoPostOutputHtml = "";

  if (records.length > 0) {
    if (totalExcluded === 0) {
      ccoMailOutputText = `Dear Team,\n\nCancellation has been done successfully.\n\nTotal Tickets: ${total}`;
      ccoMailOutputHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin-top: 0; margin-bottom: 12px;">Cancellation has been done successfully.</p><p style="margin-top: 0; margin-bottom: 12px;">Total Tickets: ${total}</p></div>`;
      ccoPostOutputText = `@taguser \nCancellation has been done successfully.\n\nTotal Tickets: ${total}`;
      ccoPostOutputHtml = `<p>@taguser </p><p>Cancellation has been done successfully.</p><br><p>Total Tickets: ${total}</p>`;
    } else {
      const summaryRows: SummaryCountRow[] = [];
      if (totalReady > 0) summaryRows.push({ label: "Cancelled (CCO)", count: totalReady, boldLabel: true });
      if (approvalPendingTickets.length > 0) summaryRows.push({ label: "Approval Pending", count: approvalPendingTickets.length, boldLabel: true });
      if (autoPmsTickets.length > 0) summaryRows.push({ label: "Auto PMS Tickets (Requires Approval)", count: autoPmsTickets.length });
      if (mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: mrCreatedTickets.length });
      if (parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: parentWorkOrderTickets.length });
      if (canceledTickets.length > 0) summaryRows.push({ label: "Already Canceled", count: canceledTickets.length });
      if (completedTickets.length > 0) summaryRows.push({ label: "Already Completed", count: completedTickets.length });

      const exceptionSections: MailSectionItem[] = [];
      if (approvalPendingTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Approval Pending Tickets (Total: ${approvalPendingTickets.length})`,
            subtitle: "Approval is pending against the following ticket(s):",
            tickets: approvalPendingTickets.map((t) => t.ticket),
            statusValue: "Approval Pending",
          })
        );
      }
      if (autoPmsTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Auto PMS Tickets (Requires Approval) (Total: ${autoPmsTickets.length})`,
            subtitle: "The following Auto PMS ticket(s) cannot be cancelled under CCO without department approval (Suraj Sir - UCPG / Vishal Sir - CPSD):",
            tickets: autoPmsTickets.map((t) => t.ticket),
            statusValue: "Requires UCPG / CPSD Approval",
          })
        );
      }
      if (mrCreatedTickets.length > 0) {
        exceptionSections.push(
          buildTicketListSection({
            title: `Material Request (MR) Created Tickets (Total: ${mrCreatedTickets.length})`,
            subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
            tickets: mrCreatedTickets.map((t) => t.ticket),
            statusValue: "MR Raised",
          })
        );
      }
      if (parentWorkOrderTickets.length > 0) {
        exceptionSections.push(buildParentLinkedExceptionSection(parentWorkOrderTickets));
      }

      const assembled = assembleCancellationOutputs({
        mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for CCO tickets (Total: ${total} tickets).`,
        mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for CCO tickets (Total: <strong>${total} tickets</strong>).`,
        postIntroText: `Cancellation has been processed for CCO tickets (Total: ${total} tickets).`,
        postIntroHtml: `Cancellation has been processed for CCO tickets (Total: <strong>${total} tickets</strong>).`,
        summaryRows,
        totalRow: { label: "Total Tickets Processed", count: total },
        postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
        exceptionSections,
      });

      ccoMailOutputText = assembled.mailText;
      ccoMailOutputHtml = assembled.mailHtml;
      ccoPostOutputText = assembled.postText;
      ccoPostOutputHtml = assembled.postHtml;
    }
  }

  return {
    allTickets,
    ccoCancellationTickets,
    autoPmsTickets,
    parentWorkOrderTickets,
    completedOrCanceledTickets,
    canceledTickets,
    completedTickets,
    approvalPendingTickets,
    mrCreatedTickets,
    allRecords: records,
    allSkippedTickets,
    ccoMailOutputText,
    ccoMailOutputHtml,
    ccoPostOutputText,
    ccoPostOutputHtml,
    excludedSegmentText,
    excludedSegmentHtml,
  };
}
// =============================================================================

export interface AccountCheckRow {
  id: string;
  ticket: string;
  parentId: string;
  parentTicket: string;
  isApprovalSent: boolean;
  isMrCreated: boolean;
  isLocked?: boolean;
  accountGroup: string;
  accountGroupCategory: "NAMO" | "NON-NAMO" | "UNCLASSIFIED";
  fgr: string;
  assetId: string;
  status: string;
  isParent: boolean;
  isChild: boolean;
  isPms: boolean;
}

export interface AccountCheckResult {
  totalCount: number;
  allRows: AccountCheckRow[];
  namoCount: number;
  nonNamoCount: number;
  unclassifiedGroupCount: number;
  parentCount: number;
  childCount: number;
  pmsCount: number;
  nonPmsCount: number;
  approvalSentCount: number;
  mrCreatedCount: number;
}

function parseDelimitedLine(line: string): string[] {
  if (line.includes("\t")) {
    return line.split("\t").map(cleanCell);
  }
  if (line.includes("|")) {
    return line
      .split("|")
      .map(cleanCell)
      .filter((tok, idx, arr) => {
        if ((idx === 0 || idx === arr.length - 1) && !tok) return false;
        return true;
      });
  }
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === "," && !inQuotes) {
      result.push(cleanCell(cur));
      cur = "";
    } else {
      cur += c;
    }
  }
  result.push(cleanCell(cur));
  return result;
}

/**
 * Account Check: Parse Salesforce SOQL Result Batch containing WorkOrder details
 * Columns: Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c,
 *          Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status
 */
export function processAccountCheckClassification(
  input: string,
  fallbackTickets: string[] = []
): AccountCheckResult {
  if (!input || !input.trim()) {
    return {
      totalCount: 0,
      allRows: [],
      namoCount: 0,
      nonNamoCount: 0,
      unclassifiedGroupCount: 0,
      parentCount: 0,
      childCount: 0,
      pmsCount: 0,
      nonPmsCount: 0,
      approvalSentCount: 0,
      mrCreatedCount: 0,
    };
  }

  const lines = input.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  let idCol = -1;
  let ticketCol = -1;
  let parentIdCol = -1;
  let parentTicketCol = -1;
  let isApprovalCol = -1;
  let isMrCol = -1;
  let groupCol = -1;
  let fgrCol = -1;
  let assetIdCol = -1;
  let statusCol = -1;

  const records: AccountCheckRow[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line)) continue;
    const tokens = parseDelimitedLine(line);
    const lowerTokens = tokens.map((t) => (t || "").toLowerCase().replace(/[^a-z0-9_.]/g, ""));

    const hasDataRecord = lowerTokens.some(
      (t) =>
        /^[a-z]\d{6,}$/i.test(t) ||
        /^0wo[a-z0-9]{12,15}$/i.test(t) ||
        /^02i[a-z0-9]{12,15}$/i.test(t)
    );

    const isHeader =
      !hasDataRecord &&
      lowerTokens.some(
        (t) =>
          t === "ticket_number_read_only__c" ||
          t === "parentworkorderid" ||
          t === "parentworkorder" ||
          t === "is_approval_sent__c" ||
          t === "is_mr_created__c" ||
          t === "account.group__c" ||
          t.includes("fgr") ||
          t === "status" ||
          t === "workorder.status" ||
          t === "ticket" ||
          t === "casenumber" ||
          t.includes("approval")
      );

    if (isHeader) {
      if (ticketCol === -1) {
        lowerTokens.forEach((tok, idx) => {
          if (!tok) return;
          if (tok === "id" || tok === "workorderid") {
            idCol = idx;
          } else if (
            tok.includes("parentworkorder.ticket") ||
            (tok.includes("ticket") && tok.includes("parent"))
          ) {
            parentTicketCol = idx;
          } else if (
            tok === "ticket_number_read_only__c" ||
            (tok.includes("ticket") && !tok.includes("parent"))
          ) {
            ticketCol = idx;
          } else if (
            tok === "parentworkorderid" ||
            (tok.includes("parent") && tok.includes("id"))
          ) {
            parentIdCol = idx;
          } else if (
            tok.includes("approval_sent") ||
            tok.includes("approval_send") ||
            tok.includes("is_approval")
          ) {
            isApprovalCol = idx;
          } else if (tok.includes("mr_created")) {
            isMrCol = idx;
          } else if (
            tok.includes("account.group") ||
            tok === "group__c" ||
            tok === "group"
          ) {
            groupCol = idx;
          } else if (tok.includes("fgr_approved_reject") || tok.includes("fgr")) {
            fgrCol = idx;
          } else if (tok === "assetid") {
            assetIdCol = idx;
          } else if (
            (tok === "status" || tok === "workorder.status" || tok === "status__c") &&
            !tok.includes("fgr") &&
            !tok.includes("crbf") &&
            !tok.includes("approval")
          ) {
            statusCol = idx;
          }
        });
      }
      continue;
    }

    if (tokens.length < 2) continue;

    let id = "";
    let ticket = "";
    let parentId = "";
    let parentTicket = "";
    let isApprovalSent = false;
    let isMrCreated = false;
    let accountGroup = "";
    let fgr = "";
    let assetId = "";
    let status = "";

    if (ticketCol !== -1 || idCol !== -1) {
      id = idCol !== -1 ? (tokens[idCol] || "") : "";
      ticket = ticketCol !== -1 ? cleanTicketToken(tokens[ticketCol] || "") : "";
      parentId = parentIdCol !== -1 ? (tokens[parentIdCol] || "") : "";
      parentTicket = parentTicketCol !== -1 ? cleanTicketToken(tokens[parentTicketCol] || "") : "";
      isApprovalSent =
        isApprovalCol !== -1 ? (tokens[isApprovalCol] || "").toLowerCase() === "true" : false;
      isMrCreated =
        isMrCol !== -1 ? (tokens[isMrCol] || "").toLowerCase() === "true" : false;
      accountGroup = groupCol !== -1 ? (tokens[groupCol] || "") : "";
      fgr = fgrCol !== -1 ? (tokens[fgrCol] || "") : "";
      assetId = assetIdCol !== -1 ? (tokens[assetIdCol] || "") : "";
      status = statusCol !== -1 ? (tokens[statusCol] || "") : "";
    } else {
      // Headerless fallback
      let assetIdx = -1;
      for (let idx = 0; idx < tokens.length; idx++) {
        const cleanId = (tokens[idx] || "").replace(/['"]/g, "").trim();
        if (cleanId.toUpperCase().startsWith("02I") && SF_ID_REGEX.test(cleanId)) {
          assetIdx = idx;
          assetId = cleanId;
          break;
        }
      }
      if (assetIdx !== -1) {
        if (assetIdx + 1 < tokens.length) {
          const cand = (tokens[assetIdx + 1] || "").trim();
          if (cand && !cand.toUpperCase().startsWith("02I") && !cand.toUpperCase().startsWith("0WO")) {
            status = cand;
          }
        }
        if (assetIdx - 1 >= 0) {
          fgr = (tokens[assetIdx - 1] || "").trim();
        }
      }
      for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
        if (assetIdx !== -1 && (tIdx === assetIdx || tIdx === assetIdx - 1 || tIdx === assetIdx + 1)) {
          continue;
        }
        const tok = tokens[tIdx] || "";
        const ct = cleanTicketToken(tok);
        const upper = tok.trim().toUpperCase();

        if (
          !/\s/.test(tok.trim()) &&
          /\d/.test(tok) &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) || /^BLK\d+$/i.test(ct) || (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket && !upper.startsWith("BLK")) {
            ticket = ct;
          } else if (upper.startsWith("BLK") || !parentTicket) {
            parentTicket = ct;
          }
        } else if (SF_ID_REGEX.test(tok.replace(/['"]/g, "").trim())) {
          const cleanId = tok.replace(/['"]/g, "").trim();
          if (cleanId.toUpperCase().startsWith("0WO")) {
            if (!id) id = cleanId;
            else if (!parentId) parentId = cleanId;
          }
        } else if (upper.includes("NAMO")) {
          accountGroup = tok.trim();
        } else if (
          !status &&
          (upper === "ACCEPTED" ||
            upper === "COMPLETED" ||
            upper === "CANCELED" ||
            upper === "IN PROGRESS" ||
            upper === "ON HOLD" ||
            upper === "OPEN")
        ) {
          status = tok.trim();
        }
      }
    }

    if (!ticket && !id) continue;

    const key = ticket || id;
    if (seenTickets.has(key)) continue;
    seenTickets.add(key);

    const groupUpper = (accountGroup || "").toUpperCase().trim();
    let accountGroupCategory: "NAMO" | "NON-NAMO" | "UNCLASSIFIED" = "UNCLASSIFIED";
    if (groupUpper.includes("NON") && groupUpper.includes("NAMO")) {
      accountGroupCategory = "NON-NAMO";
    } else if (groupUpper.includes("NAMO")) {
      accountGroupCategory = "NAMO";
    }

    const isChild = Boolean(
      (parentId && parentId.trim() !== "" && parentId.trim() !== "null" && parentId.trim() !== "-") ||
      (parentTicket && parentTicket.trim() !== "" && parentTicket.trim() !== "null" && parentTicket.trim() !== "-")
    );
    const isParent = !isChild;
    const isPms = ticket ? ticket.toUpperCase().startsWith("A") : false;

    records.push({
      id,
      ticket,
      parentId,
      parentTicket,
      isApprovalSent,
      isMrCreated,
      isLocked: isApprovalSent || isEntityLockedError(status),
      accountGroup: accountGroup || "Blank / Unknown",
      accountGroupCategory,
      fgr,
      assetId,
      status: status || "—",
      isParent,
      isChild,
      isPms,
    });
  }

  const namoCount = records.filter((r) => r.accountGroupCategory === "NAMO").length;
  const nonNamoCount = records.filter((r) => r.accountGroupCategory === "NON-NAMO").length;
  const unclassifiedGroupCount = records.filter(
    (r) => r.accountGroupCategory === "UNCLASSIFIED"
  ).length;
  const parentCount = records.filter((r) => r.isParent).length;
  const childCount = records.filter((r) => r.isChild).length;
  const pmsCount = records.filter((r) => r.isPms).length;
  const nonPmsCount = records.filter((r) => !r.isPms).length;
  const approvalSentCount = records.filter((r) => r.isApprovalSent).length;
  const mrCreatedCount = records.filter((r) => r.isMrCreated).length;

  return {
    totalCount: records.length,
    allRows: records,
    namoCount,
    nonNamoCount,
    unclassifiedGroupCount,
    parentCount,
    childCount,
    pmsCount,
    nonPmsCount,
    approvalSentCount,
    mrCreatedCount,
  };
}

// =============================================================================
// FAILED RESULTS PARSER: Step 4 Input Parser & Approval Pending / Locked Record Handler
// =============================================================================

export interface ParsedFailedResult {
  allFailedTickets: string[]; // Combined list of all failed/locked tickets
  lockedTickets: string[]; // Tickets where record lock occurred (ENTITY_IS_LOCKED -> Approval Pending)
  otherFailedTickets: string[]; // Tickets failed due to other errors/exceptions
  rawEntries: {
    ticket: string;
    id?: string;
    isLocked: boolean;
    rawError?: string;
  }[];
}

const FAILED_TICKET_FALLBACK_REGEX = /(?:^|[^A-Za-z0-9])([BISXCAD]\d{6,})(?![A-Za-z0-9])/gi;

/**
 * Parses Step 4 input containing failed cancellation results from Workbench CSV,
 * DataLoader result files, Dev Console, or manual paste.
 * Maps Salesforce IDs (0WONy...) back to Ticket Numbers via idToTicketMap.
 * Categorizes ENTITY_IS_LOCKED records as Approval Pending tickets.
 */
export function parseCancellationFailedResults(
  input: string,
  idToTicketMap?: Map<string, string> | Record<string, string>
): ParsedFailedResult {
  if (!input || !input.trim()) {
    return {
      allFailedTickets: [],
      lockedTickets: [],
      otherFailedTickets: [],
      rawEntries: [],
    };
  }

  const lookupTicketById = (idStr?: string | null): string | undefined => {
    if (!idStr) return undefined;
    const clean = idStr.trim();
    if (!idToTicketMap) return undefined;

    if (idToTicketMap instanceof Map) {
      return (
        idToTicketMap.get(clean) ||
        idToTicketMap.get(clean.toLowerCase()) ||
        (clean.length >= 15 ? idToTicketMap.get(clean.substring(0, 15)) : undefined) ||
        (clean.length >= 15 ? idToTicketMap.get(clean.substring(0, 15).toLowerCase()) : undefined)
      );
    } else {
      return (
        idToTicketMap[clean] ||
        idToTicketMap[clean.toLowerCase()] ||
        (clean.length >= 15 ? idToTicketMap[clean.substring(0, 15)] : undefined) ||
        (clean.length >= 15 ? idToTicketMap[clean.substring(0, 15).toLowerCase()] : undefined)
      );
    }
  };

  const lines = input.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  const rawEntries: { ticket: string; id?: string; isLocked: boolean; rawError?: string }[] = [];
  const seenTickets = new Set<string>();
  const lockedTickets: string[] = [];
  const otherFailedTickets: string[] = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    if (!line) continue;
    const tokens = parseDelimitedLine(line);
    if (tokens.length === 0) continue;

    // Check if line is header (data row starting with a valid Salesforce ID is never a header)
    const firstTokClean = (tokens[0] || "").replace(/['"\s]/g, "");
    const lowerTokens = tokens.map((t) => t.toLowerCase().trim());
    const isHeader =
      !SF_ID_REGEX.test(firstTokClean) &&
      lineIdx <= 1 &&
      lowerTokens.some(
        (t) =>
          t === "id" ||
          t.endsWith(".id") ||
          t === "workorderid" ||
          t === "success" ||
          t === "error" ||
          t === "status" ||
          t === "ticket_number_read_only__c" ||
          t === "ticket" ||
          t === "ticket number"
      );
    if (isHeader) continue;

    // Check if row indicates explicit success (e.g. Workbench CSV "true")
    const isExplicitSuccess = tokens.some((t) => t.trim().toLowerCase() === "true");
    const hasErrorToken = tokens.some((t) => isEntityLockedError(t) || /error|exception|fail/i.test(t));
    if (isExplicitSuccess && !hasErrorToken && !isEntityLockedError(line)) {
      continue;
    }

    let detectedId = "";
    let detectedTicket = "";
    let isLocked = isEntityLockedError(line);
    let rawError = "";

    // Multiline error detection (e.g. ticket on line N, error on line N+1)
    if (!isLocked && lineIdx + 1 < lines.length) {
      const nextLine = lines[lineIdx + 1];
      if (nextLine && isEntityLockedError(nextLine)) {
        isLocked = true;
        rawError = nextLine.trim();
      }
    }

    for (const tok of tokens) {
      if (isEntityLockedError(tok)) {
        isLocked = true;
        rawError = tok.trim();
      }

      const cleanId = tok.replace(/['"\s]/g, "").trim();
      if (SF_ID_REGEX.test(cleanId) && !cleanId.toUpperCase().startsWith("02I")) {
        detectedId = cleanId;
      }

      const ct = cleanTicketToken(tok);
      if (
        ct &&
        !isEntityLockedError(tok) &&
        !tok.includes(" ") &&
        /\d/.test(ct) &&
        !SF_ID_REGEX.test(cleanId) &&
        !/^0WO/i.test(ct) &&
        !/^02I/i.test(ct) &&
        ct.length >= 6
      ) {
        detectedTicket = ct;
      }
    }

    // If ticket was not extracted from individual token, extract via regex from line
    if (!detectedTicket) {
      const lineTicketMatches = line.match(/(?:^|[^A-Za-z0-9])([A-Za-z]\d{6,})(?![A-Za-z0-9])/g);
      if (lineTicketMatches) {
        for (const m of lineTicketMatches) {
          const ct = cleanTicketToken(m);
          if (ct && !SF_ID_REGEX.test(ct) && !/^0WO/i.test(ct) && !/^02I/i.test(ct)) {
            detectedTicket = ct;
            break;
          }
        }
      }
    }
    if (!detectedId) {
      const lineIdMatch = line.match(/(?:^|[^A-Za-z0-9])(0WO[A-Za-z0-9]{12,15})(?![A-Za-z0-9])/i);
      if (lineIdMatch && lineIdMatch[1]) {
        detectedId = lineIdMatch[1].trim();
      }
    }

    // Resolve ticket via idToTicketMap if needed
    if (!detectedTicket && detectedId) {
      const resolved = lookupTicketById(detectedId);
      if (resolved) {
        detectedTicket = resolved;
      }
    }

    const finalTicket = detectedTicket || detectedId;
    if (!finalTicket) continue;

    if (!seenTickets.has(finalTicket)) {
      seenTickets.add(finalTicket);
      if (isLocked) {
        lockedTickets.push(finalTicket);
      } else {
        otherFailedTickets.push(finalTicket);
      }
      rawEntries.push({
        ticket: finalTicket,
        id: detectedId || undefined,
        isLocked,
        rawError: rawError || undefined,
      });
    }
  }

  // Fallback: If no structured tickets were parsed, run regex extraction
  if (seenTickets.size === 0) {
    const isEntireInputLocked = isEntityLockedError(input);
    const matches = input.match(FAILED_TICKET_FALLBACK_REGEX) || [];
    for (const m of matches) {
      const ct = cleanTicketToken(m);
      if (ct && !seenTickets.has(ct)) {
        seenTickets.add(ct);
        if (isEntireInputLocked) {
          lockedTickets.push(ct);
        } else {
          otherFailedTickets.push(ct);
        }
        rawEntries.push({ ticket: ct, isLocked: isEntireInputLocked });
      }
    }
  }

  // Cross-check: If entire input contains ENTITY_IS_LOCKED and lockedTickets is empty but otherFailedTickets has items,
  // classify them all as lockedTickets (Approval Pending)
  if (lockedTickets.length === 0 && isEntityLockedError(input) && otherFailedTickets.length > 0) {
    while (otherFailedTickets.length > 0) {
      const t = otherFailedTickets.shift()!;
      lockedTickets.push(t);
    }
  }

  const allFailedTickets = [...lockedTickets, ...otherFailedTickets];

  return {
    allFailedTickets,
    lockedTickets,
    otherFailedTickets,
    rawEntries,
  };
}

// =============================================================================
// ACCOUNT-CHECK EXECUTION SUMMARY: Email & Post Output Generator (NON-NAMO / NAMO)
// =============================================================================

export interface NonNamoExecutionSummaryOutput {
  mailText: string;
  mailHtml: string;
  postText: string;
  postHtml: string;
}

export type NamoExecutionSummaryOutput = NonNamoExecutionSummaryOutput;

function buildAccountCheckExecutionSummary(
  accountCheckResult: AccountCheckResult,
  mode: "NON-NAMO" | "NAMO",
  failedTickets: string[] = [],
  lockedTickets: string[] = []
): NonNamoExecutionSummaryOutput {
  if (!accountCheckResult || accountCheckResult.totalCount === 0) {
    return {
      mailText: "",
      mailHtml: "",
      postText: "",
      postHtml: "",
    };
  }

  const allRows = accountCheckResult.allRows || [];
  const totalTickets = accountCheckResult.totalCount;

  // 1. Condition 1: Non-PMS Tickets (Starts with Non-'A' e.g. B, C, I, X, etc.)
  const nonPmsRows = allRows.filter((r) => !r.isPms);
  const nonPmsCount = nonPmsRows.length;
  const nonPmsTickets = nonPmsRows.map((r) => r.ticket).filter(Boolean);

  // 2. PMS Tickets ('A' series) & NAMO vs NON-NAMO split
  const pmsRows = allRows.filter((r) => r.isPms);
  const namoRows = pmsRows.filter((r) => r.accountGroupCategory === "NAMO");
  const nonNamoRows = pmsRows.filter((r) => r.accountGroupCategory === "NON-NAMO");
  const totalNamo = namoRows.length;
  const totalNonNamo = nonNamoRows.length;
  const namoTickets = namoRows.map((r) => r.ticket).filter(Boolean);
  const nonNamoTickets = nonNamoRows.map((r) => r.ticket).filter(Boolean);

  // 3. Record Locked tickets (Step 5 ENTITY_IS_LOCKED + row locked status)
  const cleanedLockedTickets = Array.from(
    new Set((lockedTickets || []).map(cleanTicketToken).filter(Boolean))
  );
  const lockedRowTickets = allRows
    .filter(
      (r) =>
        r.isLocked ||
        isEntityLockedError(r.status) ||
        r.status?.toLowerCase().includes("locked")
    )
    .map((r) => r.ticket)
    .filter(Boolean);

  const recordLockedTickets = Array.from(
    new Set([...cleanedLockedTickets, ...lockedRowTickets])
  );
  const recordLockedCount = recordLockedTickets.length;

  // 4. Approval Pending tickets (Is_Approval_Sent__c is true, excluding record-locked)
  const approvalSentTickets = allRows
    .filter(
      (r) =>
        (r.isApprovalSent || r.status?.toLowerCase().includes("approval")) &&
        !recordLockedTickets.includes(r.ticket)
    )
    .map((r) => r.ticket)
    .filter(Boolean);
  const approvalSentCount = approvalSentTickets.length;

  // 5. Failed tickets (excludes any ticket in recordLockedTickets or approvalSentTickets)
  let cleanedFailedTickets = Array.from(
    new Set((failedTickets || []).map(cleanTicketToken).filter(Boolean))
  ).filter((t) => !recordLockedTickets.includes(t) && !approvalSentTickets.includes(t));

  for (const t of [...cleanedFailedTickets]) {
    const row = allRows.find(
      (r) => r.ticket === t || (r.id && r.id === t) || (r.ticket && cleanTicketToken(r.ticket) === t)
    );
    if (row) {
      if (
        row.isLocked ||
        isEntityLockedError(row.status) ||
        row.status?.toLowerCase().includes("locked")
      ) {
        if (!recordLockedTickets.includes(t)) {
          recordLockedTickets.push(t);
        }
        cleanedFailedTickets = cleanedFailedTickets.filter((item) => item !== t);
      } else if (row.isApprovalSent || row.status?.toLowerCase().includes("approval")) {
        if (!approvalSentTickets.includes(t)) {
          approvalSentTickets.push(t);
        }
        cleanedFailedTickets = cleanedFailedTickets.filter((item) => item !== t);
      }
    }
  }

  const failedCount = cleanedFailedTickets.length;

  // 6. MR Raised
  const mrRaisedRows = allRows.filter((r) => r.isMrCreated);
  const mrRaisedCount = mrRaisedRows.length;
  const mrRaisedTickets = mrRaisedRows.map((r) => r.ticket).filter(Boolean);

  // 7. Parent Ticket Present / Linked (BLK/Parent tickets)
  const hasParentLink = (r: AccountCheckRow) =>
    r.isChild ||
    Boolean(
      (r.parentTicket && r.parentTicket !== "—" && r.parentTicket.toLowerCase() !== "null") ||
        (r.parentId && r.parentId !== "—" && r.parentId.toLowerCase() !== "null")
    );
  const parentLinkedRows = allRows.filter(hasParentLink);
  const parentTicketCount = parentLinkedRows.length;

  // 8. Already Completed Tickets (Strictly WorkOrder Status = 'Completed')
  const completedRows = allRows.filter((r) => {
    if (hasParentLink(r)) return false;
    return (r.status || "").toLowerCase().trim() === "completed";
  });
  const completedCount = completedRows.length;
  const completedTickets = completedRows.map((r) => r.ticket).filter(Boolean);

  // 9. Uncancelled target-group calculation
  const targetRows = mode === "NON-NAMO" ? nonNamoRows : namoRows;
  const uncancelledSet = new Set<string>();
  for (const r of targetRows) {
    const t = r.ticket;
    const isLocked = recordLockedTickets.includes(t);
    const isApproval = approvalSentTickets.includes(t);
    const isFailed = cleanedFailedTickets.includes(t);
    const isMr = r.isMrCreated;
    const isCompleted = (r.status || "").toLowerCase().trim() === "completed";

    if (isLocked || isApproval || isFailed || isMr || hasParentLink(r) || isCompleted) {
      uncancelledSet.add(t);
    }
  }
  for (const t of cleanedFailedTickets) {
    uncancelledSet.add(t);
  }
  for (const t of recordLockedTickets) {
    const r = allRows.find((row) => row.ticket === t);
    if (!r || r.accountGroupCategory === mode) {
      uncancelledSet.add(t);
    }
  }

  const targetTotal = mode === "NON-NAMO" ? totalNonNamo : totalNamo;
  const successfullyCancelled = Math.max(0, targetTotal - uncancelledSet.size);

  // 10. Active Exception Categories (Only include categories with count > 0)
  const activeExceptions: MailSectionItem[] = [];

  if (nonPmsCount > 0) {
    activeExceptions.push(
      buildTicketListSection({
        title: `Non-PMS Tickets (Total: ${nonPmsCount})`,
        tickets: nonPmsTickets,
        ticketHeader: "Ticket Number",
        statusValue: "Non-PMS Ticket",
      })
    );
  }

  if (recordLockedCount > 0) {
    activeExceptions.push(
      buildTicketListSection({
        title: `Approval Pending (Record Locked) Tickets (Total: ${recordLockedCount})`,
        subtitle: "The following ticket(s) are locked in Salesforce:",
        tickets: recordLockedTickets,
        statusValue: "Locked in Salesforce",
      })
    );
  }

  if (approvalSentCount > 0) {
    activeExceptions.push(
      buildTicketListSection({
        title: `Approval Pending Tickets (Total: ${approvalSentCount})`,
        subtitle: "Approval is pending against the following ticket(s):",
        tickets: approvalSentTickets,
        statusValue: "Approval Pending",
      })
    );
  }

  if (failedCount > 0) {
    activeExceptions.push(
      buildTicketListSection({
        title: `Failed ${mode === "NON-NAMO" ? "Non-NAMO" : "NAMO"} PMS Tickets (Total: ${failedCount})`,
        tickets: cleanedFailedTickets,
        statusValue: "Cancellation Failed",
      })
    );
  }

  if (mrRaisedCount > 0) {
    activeExceptions.push(
      buildTicketListSection({
        title: `MR Raised Tickets (Total: ${mrRaisedCount})`,
        tickets: mrRaisedTickets,
        statusValue: "MR Raised",
      })
    );
  }

  if (parentTicketCount > 0) {
    activeExceptions.push(buildParentLinkedExceptionSection(parentLinkedRows));
  }

  if (completedCount > 0) {
    activeExceptions.push(
      buildTicketListSection({
        title: `Already Completed Tickets (Total: ${completedCount})`,
        tickets: completedTickets,
        statusValue: "Completed",
      })
    );
  }

  // 11. Summary Table Rows (Clean neutral styling, zero multi-colored rows)
  const modeLabel = mode === "NON-NAMO" ? "Non-NAMO" : "NAMO";
  const summaryRows: SummaryCountRow[] = [];
  if (nonPmsCount > 0) summaryRows.push({ label: "Total Non-PMS Tickets", count: nonPmsCount, boldCount: false });
  if (totalNamo > 0) summaryRows.push({ label: "Total NAMO PMS Tickets", count: totalNamo, indent: true });
  if (totalNonNamo > 0) summaryRows.push({ label: "Total Non-NAMO PMS Tickets", count: totalNonNamo, indent: true });
  if (successfullyCancelled > 0) summaryRows.push({ label: `Successfully Cancelled (${modeLabel})`, count: successfullyCancelled, boldLabel: true });
  if (recordLockedCount > 0) summaryRows.push({ label: "Approval Pending (Record Locked)", count: recordLockedCount, boldLabel: true });
  if (approvalSentCount > 0) summaryRows.push({ label: "Approval Pending", count: approvalSentCount, boldLabel: true });
  if (failedCount > 0) summaryRows.push({ label: `Failed – ${modeLabel} Tickets`, count: failedCount, boldLabel: true });
  if (mrRaisedCount > 0) summaryRows.push({ label: "MR Raised", count: mrRaisedCount });
  if (parentTicketCount > 0) summaryRows.push({ label: "Parent Ticket Present", count: parentTicketCount });
  if (completedCount > 0) summaryRows.push({ label: "Already Completed", count: completedCount });

  // 12. Optional Section 2: Approval Requirement for opposite group
  const approvalSection =
    mode === "NON-NAMO"
      ? buildApprovalRequirementSection({
          sectionNumber: 2,
          groupLabel: "NAMO",
          approvals: [
            "RM Approval",
            "Approval from either Vishal Sir (CPSD) or Suraj Sir (UCPG)",
          ],
          tickets: namoTickets,
          requiredApprovalSummary: "RM & Vishal Sir / Suraj Sir Approval",
        })
      : buildApprovalRequirementSection({
          sectionNumber: 2,
          groupLabel: "NON-NAMO",
          approvals: ["RM Approval"],
          tickets: nonNamoTickets,
          requiredApprovalSummary: "RM Approval",
        });

  return assembleCancellationOutputs({
    mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for a total of ${totalTickets} tickets.`,
    mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for a total of <strong>${totalTickets} tickets</strong>.`,
    postIntroText: `The PMS ticket cancellation process has been executed for a total of ${totalTickets} tickets.`,
    postIntroHtml: `The PMS ticket cancellation process has been executed for a total of <strong>${totalTickets} tickets</strong>.`,
    summaryRows,
    totalRow: { label: "Total Tickets Processed", count: totalTickets },
    postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
    approvalSection,
    exceptionSections: activeExceptions,
  });
}

export function buildNonNamoExecutionSummary(
  accountCheckResult: AccountCheckResult,
  failedTickets: string[] = [],
  lockedTickets: string[] = []
): NonNamoExecutionSummaryOutput {
  return buildAccountCheckExecutionSummary(
    accountCheckResult,
    "NON-NAMO",
    failedTickets,
    lockedTickets
  );
}

export function buildNamoExecutionSummary(
  accountCheckResult: AccountCheckResult,
  failedTickets: string[] = [],
  lockedTickets: string[] = []
): NamoExecutionSummaryOutput {
  return buildAccountCheckExecutionSummary(
    accountCheckResult,
    "NAMO",
    failedTickets,
    lockedTickets
  );
}

export interface Step5OutputOptions {
  cancellationType: string;
  totalTickets: number;
  executableCount: number;
  parsedFailed: ParsedFailedResult;
  ccoApprovalExtra?: string;
  namoResult?: NamoAlgo2Result;
  nonNamoResult?: NonNamoAlgo3Result;
  accountCheckResult?: AccountCheckResult;
  ccoResult?: CcoAlgoResult;
}

export interface Step5OutputResult {
  mailText: string;
  mailHtml: string;
  postText: string;
  postHtml: string;
}

export function buildCancellationStep5Output(options: Step5OutputOptions): Step5OutputResult {
  const {
    cancellationType,
    totalTickets,
    executableCount,
    parsedFailed,
    ccoApprovalExtra = "",
    namoResult,
    nonNamoResult,
    accountCheckResult,
    ccoResult,
  } = options;

  const { lockedTickets, otherFailedTickets, allFailedTickets } = parsedFailed;
  const trimmedApprovalExtra = ccoApprovalExtra.trim();
  const approvalExtraBlock = trimmedApprovalExtra ? `\n\n${trimmedApprovalExtra}` : "";
  const approvalExtraHtmlBlock = trimmedApprovalExtra
    ? `<p><strong>${escapeMailHtml(trimmedApprovalExtra).replace(/\n/g, "<br/>")}</strong></p>`
    : "";

  // Cross-reference records if otherFailedTickets contains tickets whose approval was sent or record was locked
  const recordsToCheck: (NonNamoTicketItem | NamoTicketItem | CcoTicketItem)[] =
    ccoResult?.allRecords || nonNamoResult?.allRecords || namoResult?.allRecords || [];
  if (recordsToCheck.length > 0) {
    for (let i = otherFailedTickets.length - 1; i >= 0; i--) {
      const t = otherFailedTickets[i];
      if (!t) continue;
      const rec = recordsToCheck.find(
        (r) => r.ticket === t || (r.id && r.id === t)
      );
      if (rec && (rec.isApprovalSent || rec.isLocked || rec.skipReason?.includes("Approval Pending"))) {
        if (!lockedTickets.includes(t)) {
          lockedTickets.push(t);
        }
        otherFailedTickets.splice(i, 1);
      }
    }
  }

  const otherFailedCount = otherFailedTickets.length;
  const totalFailedCount = allFailedTickets.length;
  const baseExecutable =
    typeof executableCount === "number" && !isNaN(executableCount)
      ? executableCount
      : ccoResult?.ccoCancellationTickets.length ??
        nonNamoResult?.nonNamoCancellationTickets.length ??
        namoResult?.namoCancellationTickets.length ??
        totalTickets;
  const successCount = Math.max(0, baseExecutable - totalFailedCount);

  // 1. NON NAMO Cancellation Mode
  if (cancellationType === "NON NAMO") {
    let acResult = accountCheckResult;
    if (!acResult || acResult.totalCount === 0) {
      if (nonNamoResult && nonNamoResult.allRecords.length > 0) {
        acResult = {
          totalCount: nonNamoResult.allRecords.length,
          allRows: nonNamoResult.allRecords.map((r: NonNamoTicketItem) => ({
            ticket: r.ticket,
            id: r.id || "",
            accountGroup: r.accountGroupName || "",
            accountGroupName: r.accountGroupName || "",
            accountGroupCategory: r.accountGroupCategory,
            accountName: r.accountName || "",
            status: r.status || "",
            fgr: r.fgr || "",
            assetId: "",
            parentId: r.parentWorkOrderId || "",
            parentTicket: r.parentTicket || "",
            isParent: false,
            isChild: Boolean(r.isChild),
            isPms: r.isAutoPms,
            isApprovalSent: Boolean(r.isApprovalSent),
            isMrCreated: Boolean(r.isMrCreated),
            isLocked: r.isLocked,
          })),
          namoCount: nonNamoResult.namoTickets.length,
          nonNamoCount: nonNamoResult.allRecords.filter(
            (r: NonNamoTicketItem) => r.accountGroupCategory === "NON-NAMO"
          ).length,
          unclassifiedGroupCount: nonNamoResult.unclassifiedTickets.length,
          parentCount: nonNamoResult.parentWorkOrderTickets.length,
          childCount: nonNamoResult.parentWorkOrderTickets.length,
          pmsCount: nonNamoResult.allAutoPmsTickets.length,
          nonPmsCount: nonNamoResult.nonAutoPmsTickets.length,
          approvalSentCount: nonNamoResult.approvalPendingTickets.length,
          mrCreatedCount: nonNamoResult.mrCreatedTickets.length,
        };
      }
    }
    if (acResult && acResult.totalCount > 0) {
      return buildNonNamoExecutionSummary(acResult, otherFailedTickets, lockedTickets);
    }
  }

  // 2. NAMO Cancellation Mode
  if (cancellationType === "NAMO" && namoResult && (namoResult.allRecords.length > 0 || namoResult.allAutoPmsTickets.length > 0)) {
    const unifiedApprovalPending = Array.from(
      new Set([
        ...namoResult.approvalPendingTickets.map((t: NamoTicketItem) => t.ticket).filter(Boolean),
        ...lockedTickets,
      ])
    );
    const cleanOtherFailedTickets = otherFailedTickets.filter(
      (t: string) => !unifiedApprovalPending.includes(t)
    );
    const unifiedApprovalPendingCount = unifiedApprovalPending.length;
    const cleanOtherFailedCount = cleanOtherFailedTickets.length;
    const totalNamo =
      namoResult.allRecords.length > 0
        ? namoResult.allRecords.length
        : totalTickets || (namoResult.allAutoPmsTickets.length ?? 0);

    if (totalFailedCount === 0 && unifiedApprovalPendingCount === 0) {
      if (namoResult.allSkippedTickets.length === 0) {
        const mailText = `Dear Team,\n\nCancellation has been done successfully for NAMO tickets.\n\nTotal Tickets: ${totalNamo}`;
        const postText = `@taguser \nCancellation has been done successfully for NAMO tickets.\n\nTotal Tickets: ${totalNamo}`;
        const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully for NAMO tickets.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${totalNamo}</p></div>`;
        const postHtml = `<p>@taguser </p><p>Cancellation has been done successfully for NAMO tickets.</p><br><p>Total Tickets: ${totalNamo}</p>`;
        return { mailText, mailHtml, postText, postHtml };
      }
      return {
        mailText: namoResult.namoMailOutputText,
        mailHtml: namoResult.namoMailOutputHtml,
        postText: namoResult.namoPostOutputText,
        postHtml: namoResult.namoPostOutputHtml,
      };
    }

    const namoCanceled = namoResult.canceledTickets || namoResult.completedOrCanceledTickets.filter((t) => isStatusCanceled(t.status));
    const namoCompleted = namoResult.completedTickets || namoResult.completedOrCanceledTickets.filter((t) => !isStatusCanceled(t.status));
    const summaryRows: SummaryCountRow[] = [];
    if (namoResult.nonAutoPmsTickets.length > 0) summaryRows.push({ label: "Total Non-PMS Tickets", count: namoResult.nonAutoPmsTickets.length });
    if (namoResult.nonNamoTickets.length > 0) summaryRows.push({ label: "Total Non-NAMO PMS Tickets", count: namoResult.nonNamoTickets.length, indent: true });
    if (successCount > 0) summaryRows.push({ label: "Cancelled (NAMO)", count: successCount, boldLabel: true });
    if (unifiedApprovalPendingCount > 0) summaryRows.push({ label: "Approval Pending", count: unifiedApprovalPendingCount, boldLabel: true });
    if (cleanOtherFailedCount > 0) summaryRows.push({ label: "Failed NAMO Tickets", count: cleanOtherFailedCount, boldLabel: true });
    if (namoResult.mrCreatedTickets && namoResult.mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: namoResult.mrCreatedTickets.length });
    if (namoResult.parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: namoResult.parentWorkOrderTickets.length });
    if (namoCanceled.length > 0) summaryRows.push({ label: "Already Canceled", count: namoCanceled.length });
    if (namoCompleted.length > 0) summaryRows.push({ label: "Already Completed", count: namoCompleted.length });

    const approvalSection =
      namoResult.nonNamoTickets && namoResult.nonNamoTickets.length > 0
        ? buildApprovalRequirementSection({
            sectionNumber: 2,
            groupLabel: "NON-NAMO",
            approvals: ["RM Approval"],
            tickets: namoResult.nonNamoTickets.map((t) => t.ticket),
            requiredApprovalSummary: "RM Approval",
          })
        : undefined;

    const exceptionSections: MailSectionItem[] = [];
    if (unifiedApprovalPendingCount > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Approval Pending Tickets (Total: ${unifiedApprovalPendingCount})`,
          subtitle: "Approval is pending against the following ticket(s):",
          tickets: unifiedApprovalPending,
          statusValue: "Approval Pending",
        })
      );
    }
    if (cleanOtherFailedCount > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Failed NAMO PMS Tickets (Total: ${cleanOtherFailedCount})`,
          tickets: cleanOtherFailedTickets,
          statusValue: "Cancellation Failed",
        })
      );
    }
    if (namoResult.mrCreatedTickets && namoResult.mrCreatedTickets.length > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Material Request (MR) Created Tickets (Total: ${namoResult.mrCreatedTickets.length})`,
          subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
          tickets: namoResult.mrCreatedTickets.map((t) => t.ticket),
          statusValue: "MR Raised",
        })
      );
    }
    if (namoResult.parentWorkOrderTickets && namoResult.parentWorkOrderTickets.length > 0) {
      exceptionSections.push(buildParentLinkedExceptionSection(namoResult.parentWorkOrderTickets));
    }

    return assembleCancellationOutputs({
      mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: ${totalNamo} tickets).`,
      mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: <strong>${totalNamo} tickets</strong>).`,
      postIntroText: `Cancellation has been processed for NAMO tickets (Total: ${totalNamo} tickets).`,
      postIntroHtml: `Cancellation has been processed for NAMO tickets (Total: <strong>${totalNamo} tickets</strong>).`,
      summaryRows,
      totalRow: { label: "Total Tickets Processed", count: totalNamo },
      postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
      approvalSection,
      exceptionSections,
    });
  } else if (cancellationType === "NAMO") {
    let acResult = accountCheckResult;
    if (!acResult || acResult.totalCount === 0) {
      if (namoResult && namoResult.allRecords.length > 0) {
        acResult = {
          totalCount: namoResult.allRecords.length,
          allRows: namoResult.allRecords.map((r: NamoTicketItem) => ({
            ticket: r.ticket,
            id: r.id || "",
            accountGroup: r.accountGroupName || "",
            accountGroupName: r.accountGroupName || "",
            accountGroupCategory: r.accountGroupCategory,
            accountName: r.accountName || "",
            status: r.status || "",
            fgr: r.fgr || "",
            assetId: "",
            parentId: r.parentWorkOrderId || "",
            parentTicket: r.parentTicket || "",
            isParent: false,
            isChild: Boolean(r.isChild),
            isPms: r.isAutoPms,
            isApprovalSent: Boolean(r.isApprovalSent),
            isMrCreated: Boolean(r.isMrCreated),
            isLocked: r.isLocked,
          })),
          namoCount: namoResult.namoCancellationTickets.length,
          nonNamoCount: namoResult.nonNamoTickets.length,
          unclassifiedGroupCount: namoResult.unclassifiedTickets.length,
          parentCount: namoResult.parentWorkOrderTickets.length,
          childCount: namoResult.parentWorkOrderTickets.length,
          pmsCount: namoResult.allAutoPmsTickets.length,
          nonPmsCount: namoResult.nonAutoPmsTickets.length,
          approvalSentCount: namoResult.approvalPendingTickets.length,
          mrCreatedCount: namoResult.mrCreatedTickets.length,
        };
      }
    }
    if (acResult && acResult.totalCount > 0) {
      return buildNamoExecutionSummary(acResult, otherFailedTickets, lockedTickets);
    }
  }

  // 3. NON NAMO Cancellation Mode (without Account Check)
  if (
    cancellationType === "NON NAMO" &&
    nonNamoResult &&
    (nonNamoResult.allRecords.length > 0 || nonNamoResult.allAutoPmsTickets.length > 0)
  ) {
    const unifiedApprovalPending = Array.from(
      new Set([
        ...nonNamoResult.approvalPendingTickets.map((t: NonNamoTicketItem) => t.ticket).filter(Boolean),
        ...lockedTickets,
      ])
    );
    const cleanOtherFailedTickets = otherFailedTickets.filter(
      (t: string) => !unifiedApprovalPending.includes(t)
    );
    const unifiedApprovalPendingCount = unifiedApprovalPending.length;
    const cleanOtherFailedCount = cleanOtherFailedTickets.length;

    if (totalFailedCount === 0) {
      return {
        mailText: nonNamoResult.nonNamoMailOutputText,
        mailHtml: nonNamoResult.nonNamoMailOutputHtml,
        postText: nonNamoResult.nonNamoPostOutputText,
        postHtml: nonNamoResult.nonNamoPostOutputHtml,
      };
    }

    const totalAuto = nonNamoResult.allAutoPmsTickets.length;
    const nonNamoCanceled = nonNamoResult.canceledTickets || nonNamoResult.completedOrCanceledTickets.filter((t) => isStatusCanceled(t.status));
    const nonNamoCompleted = nonNamoResult.completedTickets || nonNamoResult.completedOrCanceledTickets.filter((t) => !isStatusCanceled(t.status));
    const summaryRows: SummaryCountRow[] = [];
    if (nonNamoResult.nonAutoPmsTickets.length > 0) summaryRows.push({ label: "Total Non-PMS Tickets", count: nonNamoResult.nonAutoPmsTickets.length });
    if (nonNamoResult.namoTickets.length > 0) summaryRows.push({ label: "Total NAMO PMS Tickets", count: nonNamoResult.namoTickets.length, indent: true });
    if (successCount > 0) summaryRows.push({ label: "Cancelled (NON-NAMO)", count: successCount, boldLabel: true });
    if (unifiedApprovalPendingCount > 0) summaryRows.push({ label: "Approval Pending", count: unifiedApprovalPendingCount, boldLabel: true });
    if (cleanOtherFailedCount > 0) summaryRows.push({ label: "Failed NON-NAMO Tickets", count: cleanOtherFailedCount, boldLabel: true });
    if (nonNamoResult.mrCreatedTickets && nonNamoResult.mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: nonNamoResult.mrCreatedTickets.length });
    if (nonNamoResult.parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: nonNamoResult.parentWorkOrderTickets.length });
    if (nonNamoCanceled.length > 0) summaryRows.push({ label: "Already Canceled", count: nonNamoCanceled.length });
    if (nonNamoCompleted.length > 0) summaryRows.push({ label: "Already Completed", count: nonNamoCompleted.length });
    if (nonNamoResult.unclassifiedTickets.length > 0) summaryRows.push({ label: "Unclassified / Blank Group", count: nonNamoResult.unclassifiedTickets.length });

    const approvalSection =
      nonNamoResult.namoTickets && nonNamoResult.namoTickets.length > 0
        ? buildApprovalRequirementSection({
            sectionNumber: 2,
            groupLabel: "NAMO",
            approvals: [
              "RM Approval",
              "Approval from either Vishal Sir (CPSD) or Suraj Sir (UCPG)",
            ],
            tickets: nonNamoResult.namoTickets.map((t) => t.ticket),
            requiredApprovalSummary: "RM & Vishal Sir / Suraj Sir Approval",
          })
        : undefined;

    const exceptionSections: MailSectionItem[] = [];
    if (unifiedApprovalPendingCount > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Approval Pending Tickets (Total: ${unifiedApprovalPendingCount})`,
          subtitle: "Approval is pending against the following ticket(s):",
          tickets: unifiedApprovalPending,
          statusValue: "Approval Pending",
        })
      );
    }
    if (cleanOtherFailedCount > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Failed NON-NAMO PMS Tickets (Total: ${cleanOtherFailedCount})`,
          tickets: cleanOtherFailedTickets,
          statusValue: "Cancellation Failed",
        })
      );
    }
    if (nonNamoResult.mrCreatedTickets && nonNamoResult.mrCreatedTickets.length > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Material Request (MR) Created Tickets (Total: ${nonNamoResult.mrCreatedTickets.length})`,
          subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
          tickets: nonNamoResult.mrCreatedTickets.map((t) => t.ticket),
          statusValue: "MR Raised",
        })
      );
    }
    if (nonNamoResult.parentWorkOrderTickets && nonNamoResult.parentWorkOrderTickets.length > 0) {
      exceptionSections.push(buildParentLinkedExceptionSection(nonNamoResult.parentWorkOrderTickets));
    }

    return assembleCancellationOutputs({
      mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total Auto PMS: ${totalAuto} tickets).`,
      mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total Auto PMS: <strong>${totalAuto} tickets</strong>).`,
      postIntroText: `Cancellation has been processed for NON-NAMO tickets (Total Auto PMS: ${totalAuto} tickets).`,
      postIntroHtml: `Cancellation has been processed for NON-NAMO tickets (Total Auto PMS: <strong>${totalAuto} tickets</strong>).`,
      summaryRows,
      totalRow: { label: "Total Tickets Processed", count: nonNamoResult.allRecords.length || totalAuto },
      postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
      approvalSection,
      exceptionSections,
    });
  }

  // 3.5 CCO Cancellation Mode (with rich CCO classification result)
  if (
    cancellationType === "CCO" &&
    ccoResult &&
    (ccoResult.allRecords.length > 0 || ccoResult.allTickets.length > 0)
  ) {
    const unifiedApprovalPending = Array.from(
      new Set([
        ...ccoResult.approvalPendingTickets.map((t: CcoTicketItem) => t.ticket).filter(Boolean),
        ...lockedTickets,
      ])
    );
    const cleanOtherFailedTickets = otherFailedTickets.filter(
      (t: string) => !unifiedApprovalPending.includes(t)
    );
    const unifiedApprovalPendingCount = unifiedApprovalPending.length;
    const cleanOtherFailedCount = cleanOtherFailedTickets.length;
    const totalCco =
      ccoResult.allRecords.length > 0
        ? ccoResult.allRecords.length
        : totalTickets || (ccoResult.allTickets.length ?? 0);

    if (totalFailedCount === 0 && unifiedApprovalPendingCount === 0) {
      if (ccoResult.allSkippedTickets.length === 0) {
        const mailText = `Dear Team,\n\nCancellation has been done successfully.\n\nTotal Tickets: ${totalCco}${approvalExtraBlock}`;
        const postText = `@taguser \nCancellation has been done successfully.\n\nTotal Tickets: ${totalCco}${approvalExtraBlock}`;
        const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${totalCco}</p>${approvalExtraHtmlBlock}</div>`;
        const postHtml = `<p>@taguser </p><p>Cancellation has been done successfully.</p><p>Total Tickets: ${totalCco}</p>${approvalExtraHtmlBlock}`;
        return { mailText, mailHtml, postText, postHtml };
      }
      return {
        mailText: `${ccoResult.ccoMailOutputText}${approvalExtraBlock}`,
        mailHtml: `${ccoResult.ccoMailOutputHtml}${approvalExtraHtmlBlock}`,
        postText: `${ccoResult.ccoPostOutputText}${approvalExtraBlock}`,
        postHtml: `${ccoResult.ccoPostOutputHtml}${approvalExtraHtmlBlock}`,
      };
    }

    const ccoCanceled = ccoResult.canceledTickets || ccoResult.completedOrCanceledTickets.filter((t) => isStatusCanceled(t.status));
    const ccoCompleted = ccoResult.completedTickets || ccoResult.completedOrCanceledTickets.filter((t) => !isStatusCanceled(t.status));
    const summaryRows: SummaryCountRow[] = [];
    if (successCount > 0) summaryRows.push({ label: "Cancelled (CCO)", count: successCount, boldLabel: true });
    if (unifiedApprovalPendingCount > 0) summaryRows.push({ label: "Approval Pending", count: unifiedApprovalPendingCount, boldLabel: true });
    if (cleanOtherFailedCount > 0) summaryRows.push({ label: "Failed CCO Tickets", count: cleanOtherFailedCount, boldLabel: true });
    if (ccoResult.autoPmsTickets.length > 0) summaryRows.push({ label: "Auto PMS Tickets (Requires Approval)", count: ccoResult.autoPmsTickets.length });
    if (ccoResult.mrCreatedTickets && ccoResult.mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: ccoResult.mrCreatedTickets.length });
    if (ccoResult.parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: ccoResult.parentWorkOrderTickets.length });
    if (ccoCanceled.length > 0) summaryRows.push({ label: "Already Canceled", count: ccoCanceled.length });
    if (ccoCompleted.length > 0) summaryRows.push({ label: "Already Completed", count: ccoCompleted.length });

    const exceptionSections: MailSectionItem[] = [];
    if (unifiedApprovalPendingCount > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Approval Pending Tickets (Total: ${unifiedApprovalPendingCount})`,
          subtitle: "Approval is pending against the following ticket(s):",
          tickets: unifiedApprovalPending,
          statusValue: "Approval Pending",
        })
      );
    }
    if (cleanOtherFailedCount > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Failed CCO Tickets (Total: ${cleanOtherFailedCount})`,
          tickets: cleanOtherFailedTickets,
          statusValue: "Cancellation Failed",
        })
      );
    }
    if (ccoResult.autoPmsTickets.length > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Auto PMS Tickets (Requires Approval) (Total: ${ccoResult.autoPmsTickets.length})`,
          subtitle: "The following Auto PMS ticket(s) cannot be cancelled under CCO without department approval (Suraj Sir - UCPG / Vishal Sir - CPSD):",
          tickets: ccoResult.autoPmsTickets.map((t: CcoTicketItem) => t.ticket),
          statusValue: "Requires UCPG / CPSD Approval",
        })
      );
    }
    if (ccoResult.mrCreatedTickets && ccoResult.mrCreatedTickets.length > 0) {
      exceptionSections.push(
        buildTicketListSection({
          title: `Material Request (MR) Created Tickets (Total: ${ccoResult.mrCreatedTickets.length})`,
          subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
          tickets: ccoResult.mrCreatedTickets.map((t: CcoTicketItem) => t.ticket),
          statusValue: "MR Raised",
        })
      );
    }
    if (ccoResult.parentWorkOrderTickets.length > 0) {
      exceptionSections.push(buildParentLinkedExceptionSection(ccoResult.parentWorkOrderTickets));
    }

    return assembleCancellationOutputs({
      mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for CCO tickets (Total: ${totalCco} tickets).`,
      mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for CCO tickets (Total: <strong>${totalCco} tickets</strong>).`,
      postIntroText: `Cancellation has been processed for CCO tickets (Total: ${totalCco} tickets).`,
      postIntroHtml: `Cancellation has been processed for CCO tickets (Total: <strong>${totalCco} tickets</strong>).`,
      summaryRows,
      totalRow: { label: "Total Tickets Processed", count: totalCco },
      postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
      exceptionSections,
      extraText: approvalExtraBlock,
      extraHtml: approvalExtraHtmlBlock,
    });
  }

  // 4. CCO / Default Mode
  if (totalFailedCount === 0) {
    const mailText = `Dear Team,\n\nCancellation has been done successfully.\n\nTotal Tickets: ${totalTickets}${approvalExtraBlock}`;
    const postText = `@taguser \nCancellation has been done successfully.\n\nTotal Tickets: ${totalTickets}${approvalExtraBlock}`;
    const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${totalTickets}</p>${approvalExtraHtmlBlock}</div>`;
    const postHtml = `<p>@taguser </p><p>Cancellation has been done successfully.</p><p>Total Tickets: ${totalTickets}</p>${approvalExtraHtmlBlock}`;
    return { mailText, mailHtml, postText, postHtml };
  }

  const fallbackSummaryRows: SummaryCountRow[] = [];
  if (successCount > 0) fallbackSummaryRows.push({ label: "Cancelled Tickets", count: successCount, boldLabel: true });
  if (lockedTickets.length > 0) fallbackSummaryRows.push({ label: "Approval Pending", count: lockedTickets.length, boldLabel: true });
  if (otherFailedCount > 0) fallbackSummaryRows.push({ label: "Failed Tickets", count: otherFailedCount, boldLabel: true });

  const fallbackExceptions: MailSectionItem[] = [];
  if (lockedTickets.length > 0) {
    fallbackExceptions.push(
      buildTicketListSection({
        title: `Approval Pending Tickets (Total: ${lockedTickets.length})`,
        subtitle: "Approval is pending against the following ticket(s):",
        tickets: lockedTickets,
        statusValue: "Approval Pending",
      })
    );
  }
  if (otherFailedCount > 0) {
    fallbackExceptions.push(
      buildTicketListSection({
        title: `Failed Tickets (Total: ${otherFailedCount})`,
        tickets: otherFailedTickets,
        statusValue: "Cancellation Failed",
      })
    );
  }

  return assembleCancellationOutputs({
    mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for a total of ${totalTickets} tickets.`,
    mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for a total of <strong>${totalTickets} tickets</strong>.`,
    postIntroText: `Cancellation has been processed for a total of ${totalTickets} tickets.`,
    postIntroHtml: `Cancellation has been processed for a total of <strong>${totalTickets} tickets</strong>.`,
    summaryRows: fallbackSummaryRows,
    totalRow: { label: "Total Tickets Processed", count: totalTickets },
    postSummaryRows: fallbackSummaryRows.map((r) => ({ label: r.label, count: r.count })),
    exceptionSections: fallbackExceptions,
    extraText: approvalExtraBlock,
    extraHtml: approvalExtraHtmlBlock,
  });
}
