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
function normalizeBoxTickets(items: string[]): string[] {
  return items.map((it) => it.replace(/^\s*[•\-\*]\s*/, "").trim()).filter(Boolean);
}

export function renderAsciiBox(
  title: string,
  subtitle?: string,
  items: string[] = [],
  targetWidth: number = 72,
  includeHighVolumeNotice: boolean = true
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
  const cleanItems = normalizeBoxTickets(items);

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

    if (includeHighVolumeNotice && cleanItems.length > 20) {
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

/**
 * Render an Outlook-compatible single-cell rectangular table box containing
 * comma-separated ticket numbers (prevents repetitive multi-row tables).
 */
export function renderMailTicketBoxHtml(
  tickets: string[],
  options: { maxWidth?: number; padding?: string; fontSize?: string } = {}
): string {
  const cleanTickets = normalizeBoxTickets(tickets);
  if (cleanTickets.length === 0) return "";
  const { maxWidth = 650, padding = "8px 12px", fontSize = "12px" } = options;
  return `<table style="border-collapse: collapse; width: 100%; max-width: ${maxWidth}px; margin: 4px 0 8px 0; border: 1px solid #cbd5e1;"><tbody><tr><td style="padding: ${padding}; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: ${fontSize}; line-height: 1.55; color: inherit; word-break: break-word;">${escapeMailHtml(cleanTickets.join(", "))}</td></tr></tbody></table>`;
}

function renderMailTicketBoxText(tickets: string[], targetWidth: number = 70): string {
  const cleanTickets = normalizeBoxTickets(tickets);
  if (cleanTickets.length === 0) return "";
  return renderAsciiBox("", undefined, cleanTickets, targetWidth, false);
}

function renderPostTicketBoxHtml(joinedTickets: string, marginTop: string = "4px"): string {
  return `<p style="margin: ${marginTop} 0 8px 0; padding: 8px 12px; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 12px; line-height: 1.55; word-break: break-word;">${escapeMailHtml(joinedTickets)}</p>`;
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
        `<th style="padding: ${cellPadding}; border: 1px solid #cbd5e1; color: #0f172a;${col.align ? ` text-align: ${col.align};` : ""}">${escapeMailHtml(col.header)}</th>`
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

  return `<table style="border-collapse: collapse; width: 100%; max-width: ${maxWidth}px; font-size: ${fontSize}; margin-top: 4px; border: 1px solid #cbd5e1;"><thead><tr style="background-color: #f1f5f9; color: #0f172a; text-align: left;">${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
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
      <tr style="background-color: #f1f5f9; color: #0f172a; text-align: left;">
        <th style="padding: 6px 12px; border: 1px solid #cbd5e1; color: #0f172a;">Ticket Category / Status</th>
        <th style="padding: 6px 12px; border: 1px solid #cbd5e1; color: #0f172a; text-align: right;">Ticket Count</th>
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
  bulletPoints?: string[];
  boxIntro?: string;
  tickets?: string[];
  rows?: { ticket: string; status: string }[];
  ticketHeader?: string;
  statusHeader?: string;
  statusValue?: string;
}): MailSectionItem {
  const {
    title,
    subtitle,
    bulletPoints,
    boxIntro,
    tickets = [],
    rows,
    ticketHeader = "PMS Ticket",
    statusHeader = "Status / Remarks",
    statusValue,
  } = options;

  const normalizedRows = (rows
    ? rows
    : tickets.map((t) => ({ ticket: t, status: statusValue || "" }))
  ).filter((r) => Boolean(r.ticket));

  const groupMap = new Map<string, string[]>();
  for (const row of normalizedRows) {
    const statusKey = (row.status || "").trim();
    const list = groupMap.get(statusKey);
    if (list) {
      list.push(row.ticket);
    } else {
      groupMap.set(statusKey, [row.ticket]);
    }
  }
  const statusGroups = Array.from(groupMap, ([status, groupTickets]) => ({
    status,
    tickets: groupTickets,
  }));

  // Smart handling: whenever all tickets share one status OR any status repeats across rows,
  // consolidate comma-separated tickets into rectangular box(es) with points above instead of repeating rows.
  const useBoxFormat = statusGroups.length <= 1 || statusGroups.length < normalizedRows.length;

  const onlyGroup = statusGroups.length === 1 ? statusGroups[0] : undefined;
  if (useBoxFormat && normalizedRows.length > 0) {
    const mailTextParts: string[] = [];
    const mailHtmlParts: string[] = [];
    const postTextParts: string[] = [];
    const postHtmlParts: string[] = [];

    if (subtitle) {
      mailTextParts.push(subtitle);
      mailHtmlParts.push(
        `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(subtitle)}</p>`
      );
      postTextParts.push(subtitle);
      postHtmlParts.push(`<p style="margin: 4px 0 6px 0;">${escapeMailHtml(subtitle)}</p>`);
    }

    if (bulletPoints && bulletPoints.length > 0) {
      mailTextParts.push(bulletPoints.map((p) => `• ${p}`).join("\n"));
      mailHtmlParts.push(
        `<ul style="list-style-type: disc; margin: 2px 0 6px 20px; padding: 0; font-size: 12px; color: inherit;">${bulletPoints
          .map((p) => `<li style="margin: 1px 0;">${escapeMailHtml(p)}</li>`)
          .join("")}</ul>`
      );
      postTextParts.push(bulletPoints.map((p) => `• ${p}`).join("\n"));
      postHtmlParts.push(
        `<p style="margin: 2px 0 6px 0;">${bulletPoints
          .map((p) => `• ${escapeMailHtml(p)}`)
          .join("<br/>")}</p>`
      );
    }

    if (boxIntro) {
      mailTextParts.push(boxIntro);
      mailHtmlParts.push(
        `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(boxIntro)}</p>`
      );
      postTextParts.push(boxIntro);
      postHtmlParts.push(`<p style="margin: 2px 0 6px 0;">${escapeMailHtml(boxIntro)}</p>`);
    }

    if (onlyGroup) {
      if ((!bulletPoints || bulletPoints.length === 0) && onlyGroup.status) {
        const pointText = `• ${statusHeader}: ${onlyGroup.status}`;
        mailTextParts.push(pointText);
        mailHtmlParts.push(
          `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">• <strong>${escapeMailHtml(statusHeader)}:</strong> ${escapeMailHtml(onlyGroup.status)}</p>`
        );
        postTextParts.push(pointText);
        postHtmlParts.push(
          `<p style="margin: 2px 0 6px 0;">• <strong>${escapeMailHtml(statusHeader)}:</strong> ${escapeMailHtml(onlyGroup.status)}</p>`
        );
      }
      const joinedTickets = onlyGroup.tickets.join(", ");
      mailTextParts.push(renderMailTicketBoxText(onlyGroup.tickets));
      mailHtmlParts.push(renderMailTicketBoxHtml(onlyGroup.tickets));
      postTextParts.push(joinedTickets);
      postHtmlParts.push(renderPostTicketBoxHtml(joinedTickets, "4px"));
    } else {
      statusGroups.forEach((group, groupIdx) => {
        const label = group.status || "Other";
        const groupHeading = `• ${statusHeader}: ${label} (Total: ${group.tickets.length})`;
        const topMargin = groupIdx === 0 ? "4px" : "8px";
        const joinedTickets = group.tickets.join(", ");
        mailTextParts.push(`${groupHeading}\n${renderMailTicketBoxText(group.tickets)}`);
        mailHtmlParts.push(
          `<p style="margin: ${topMargin} 0 4px 0; font-size: 12px; color: inherit;">• <strong>${escapeMailHtml(statusHeader)}:</strong> ${escapeMailHtml(label)} (Total: ${group.tickets.length})</p>${renderMailTicketBoxHtml(group.tickets)}`
        );
        postTextParts.push(`${groupHeading}\n${joinedTickets}`);
        postHtmlParts.push(
          `<p style="margin: ${topMargin} 0 4px 0;">• <strong>${escapeMailHtml(statusHeader)}:</strong> ${escapeMailHtml(label)} (Total: ${group.tickets.length})</p>${renderPostTicketBoxHtml(joinedTickets, "0")}`
        );
      });
    }

    return {
      title,
      subtitle,
      mailTextBody: mailTextParts.join("\n"),
      mailHtmlBody: mailHtmlParts.join(""),
      postTextBody: postTextParts.join("\n"),
      postHtmlBody: postHtmlParts.join(""),
    };
  }

  const hasStatusColumn = Boolean(rows || statusValue);
  const columns: MailTableColumn<{ ticket: string; status: string }>[] = hasStatusColumn
    ? [
        { header: ticketHeader, mono: true, value: (r) => r.ticket },
        { header: statusHeader, value: (r) => r.status },
      ]
    : [{ header: ticketHeader, mono: true, value: (r) => r.ticket }];

  const mdTable = renderMarkdownDataTable(normalizedRows, columns);
  const htmlTable = renderMailDataTable(normalizedRows, columns);

  const mailTextBody = subtitle ? `${subtitle}\n${mdTable}` : mdTable;
  const mailHtmlBody = subtitle
    ? `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(subtitle)}</p>${htmlTable}`
    : htmlTable;
  const postListText = normalizedRows
    .map((r) => (r.status ? `• ${r.ticket} — ${r.status}` : `• ${r.ticket}`))
    .join("\n");
  const postListHtml = normalizedRows
    .map((r) =>
      r.status
        ? `• ${escapeMailHtml(r.ticket)} — ${escapeMailHtml(r.status)}`
        : `• ${escapeMailHtml(r.ticket)}`
    )
    .join("<br/>");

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
  sectionNumber: number = 2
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

function buildOppositeGroupExceptionSection(options: {
  groupLabel: "NAMO" | "NON-NAMO";
  tickets: string[];
}): MailSectionItem | undefined {
  const { groupLabel, tickets } = options;
  if (tickets.length === 0) return undefined;
  const isNamo = groupLabel === "NAMO";
  return buildTicketListSection({
    title: `${groupLabel} Tickets – Approval Requirement (Total: ${tickets.length})`,
    subtitle: isNamo
      ? "Cancellation of NAMO PMS tickets requires the following mandatory approvals:"
      : "Cancellation of NON-NAMO PMS tickets requires the following mandatory approval:",
    bulletPoints: isNamo
      ? ["RM Approval", "Approval from either Vishal Sir (CPSD) or Suraj Sir (UCPG)"]
      : ["RM Approval"],
    boxIntro: isNamo
      ? `The ${tickets.length} NAMO PMS ticket(s) will remain pending until the required approvals are obtained:`
      : `The ${tickets.length} NON-NAMO PMS ticket(s) will remain pending until the required approval is obtained:`,
    tickets,
    statusHeader: "Required Approval",
    statusValue: isNamo ? "RM & Vishal Sir / Suraj Sir Approval" : "RM Approval",
  });
}

function buildCombinedApprovalExceptionSection(options: {
  lockedTickets?: string[];
  approvalSentTickets?: string[];
}): MailSectionItem | undefined {
  const lockedList = Array.from(new Set((options.lockedTickets || []).filter(Boolean)));
  const lockedSet = new Set(lockedList);
  const sentOnly = Array.from(
    new Set((options.approvalSentTickets || []).filter((t) => Boolean(t) && !lockedSet.has(t)))
  );
  const combined = [...lockedList, ...sentOnly];
  if (combined.length === 0) return undefined;

  if (lockedList.length > 0 && sentOnly.length === 0) {
    return buildTicketListSection({
      title: `Approval Pending (Record Locked) Tickets (Total: ${combined.length})`,
      subtitle: "The following ticket(s) are locked in Salesforce and cannot be cancelled:",
      tickets: combined,
      statusValue: "Locked in Salesforce (Approval Pending)",
    });
  }

  if (lockedList.length === 0) {
    return buildTicketListSection({
      title: `Approval Pending Tickets (Total: ${combined.length})`,
      subtitle: "The following ticket(s) have approval pending in Salesforce and cannot be cancelled:",
      tickets: combined,
      statusValue: "Approval Pending",
    });
  }

  return buildTicketListSection({
    title: `Approval Pending Tickets (Total: ${combined.length})`,
    subtitle: "The following ticket(s) have approval pending in Salesforce and cannot be cancelled:",
    rows: combined.map((ticket) => ({
      ticket,
      status: lockedSet.has(ticket)
        ? "Locked in Salesforce (Approval Pending)"
        : "Approval Pending",
    })),
  });
}

function parseAutoPmsApprovalSegment(extraText: string): { ticket: string; status: string }[] {
  if (!extraText.trim()) return [];
  const approvalMap = new Map<string, Set<string>>();
  let currentApproval = "";

  for (const rawLine of extraText.split(/[\r\n]+/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^UCPG\b/i.test(line)) {
      currentApproval = "Suraj Sir (UCPG)";
    } else if (/^CPSD\b/i.test(line)) {
      currentApproval = "Vishal Sir (CPSD)";
    } else if (line.startsWith("-") && currentApproval) {
      const token = cleanTicketToken(line.replace(/^-+\s*/, "").split(/\s+/)[0]);
      if (!token) continue;
      if (!approvalMap.has(token)) approvalMap.set(token, new Set());
      approvalMap.get(token)!.add(currentApproval);
    }
  }

  return Array.from(approvalMap.entries()).map(([ticket, approvals]) => ({
    ticket,
    status: Array.from(approvals).join(" / "),
  }));
}

function mergeAutoPmsRows(
  baseTickets: string[],
  extraRows: { ticket: string; status: string }[]
): { ticket: string; status: string }[] {
  const merged = new Map<string, string>();
  const extraMap = new Map(extraRows.map((r) => [r.ticket, r.status]));
  for (const ticket of baseTickets) {
    if (!ticket) continue;
    merged.set(ticket, extraMap.get(ticket) || "Suraj Sir (UCPG) / Vishal Sir (CPSD)");
  }
  for (const row of extraRows) {
    if (row.ticket && !merged.has(row.ticket)) {
      merged.set(row.ticket, row.status || "Suraj Sir (UCPG) / Vishal Sir (CPSD)");
    }
  }
  return Array.from(merged.entries()).map(([ticket, status]) => ({ ticket, status }));
}

function buildStandardExceptionSections<
  P extends { ticket: string; parentWorkOrderId?: string; parentTicket?: string; parentId?: string; status?: string }
>(options: {
  mrTickets?: string[];
  parentRows?: P[];
  lockedTickets?: string[];
  approvalSentTickets?: string[];
  oppositeGroup?: { label: "NAMO" | "NON-NAMO"; tickets: string[] };
  autoPmsTickets?: string[];
  autoPmsRows?: { ticket: string; status: string }[];
  failedTickets?: string[];
  failedModeLabel?: string;
  unclassifiedTickets?: string[];
  nonPmsTickets?: string[];
  canceledTickets?: string[];
  completedTickets?: string[];
}): MailSectionItem[] {
  const sections: MailSectionItem[] = [];
  const {
    mrTickets = [],
    parentRows = [],
    lockedTickets = [],
    approvalSentTickets = [],
    oppositeGroup,
    autoPmsTickets = [],
    autoPmsRows,
    failedTickets = [],
    failedModeLabel = "",
    unclassifiedTickets = [],
    nonPmsTickets = [],
    canceledTickets = [],
    completedTickets = [],
  } = options;

  if (mrTickets.length > 0) {
    sections.push(
      buildTicketListSection({
        title: `Material Request (MR) Created Tickets (Total: ${mrTickets.length})`,
        subtitle: "The following ticket(s) have an active Material Request created and cannot be cancelled:",
        tickets: mrTickets,
        statusValue: "MR Raised",
      })
    );
  }
  if (parentRows.length > 0) {
    const parentSection = buildParentLinkedExceptionSection(parentRows);
    if (parentSection) {
      sections.push(parentSection);
    }
  }
  const approvalItem = buildCombinedApprovalExceptionSection({
    lockedTickets,
    approvalSentTickets,
  });
  if (approvalItem) {
    sections.push(approvalItem);
  }
  if (oppositeGroup && oppositeGroup.tickets.length > 0) {
    const oppItem = buildOppositeGroupExceptionSection({
      groupLabel: oppositeGroup.label,
      tickets: oppositeGroup.tickets,
    });
    if (oppItem) sections.push(oppItem);
  }
  const normalizedAutoPmsRows =
    autoPmsRows && autoPmsRows.length > 0
      ? autoPmsRows
      : autoPmsTickets.map((ticket) => ({
          ticket,
          status: "Suraj Sir (UCPG) / Vishal Sir (CPSD)",
        }));
  if (normalizedAutoPmsRows.length > 0) {
    sections.push(
      buildTicketListSection({
        title: `Auto PMS Tickets (Requires Approval) (Total: ${normalizedAutoPmsRows.length})`,
        subtitle: "The following Auto PMS ticket(s) cannot be cancelled under CCO until Suraj Sir (UCPG) / Vishal Sir (CPSD) approval is obtained:",
        rows: normalizedAutoPmsRows,
        statusHeader: "Required Approval",
      })
    );
  }
  if (failedTickets.length > 0) {
    const labelPrefix = failedModeLabel ? `${failedModeLabel} ` : "";
    sections.push(
      buildTicketListSection({
        title: `Failed ${labelPrefix}Tickets (Total: ${failedTickets.length})`,
        subtitle: "Cancellation failed for the following ticket(s):",
        tickets: failedTickets,
        statusValue: "Cancellation Failed",
      })
    );
  }
  if (nonPmsTickets.length > 0) {
    sections.push(
      buildTicketListSection({
        title: `Non-PMS Tickets (Total: ${nonPmsTickets.length})`,
        subtitle: "The following non-PMS ticket(s) were excluded from PMS cancellation:",
        tickets: nonPmsTickets,
        ticketHeader: "Ticket Number",
        statusValue: "Non-PMS Ticket",
      })
    );
  }
  if (canceledTickets.length > 0) {
    sections.push(
      buildTicketListSection({
        title: `Already Canceled Tickets (Total: ${canceledTickets.length})`,
        subtitle: "The following ticket(s) are already in Canceled status:",
        tickets: canceledTickets,
        statusValue: "Canceled",
      })
    );
  }
  if (completedTickets.length > 0) {
    sections.push(
      buildTicketListSection({
        title: `Already Completed Tickets (Total: ${completedTickets.length})`,
        subtitle: "The following ticket(s) are already in Completed status:",
        tickets: completedTickets,
        statusValue: "Completed",
      })
    );
  }
  // Last step: Blank / unknown Account.Group__c tickets held for verification
  if (unclassifiedTickets.length > 0) {
    sections.push(
      buildTicketListSection({
        title: `Unverified / Blank Group Tickets (Total: ${unclassifiedTickets.length})`,
        subtitle: "The following ticket(s) have a blank or unknown account group and cannot be processed until verified:",
        tickets: unclassifiedTickets,
        statusValue: "Unverified / Blank Group",
      })
    );
  }

  return sections;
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
  const cleanItems = normalizeBoxTickets(items);
  if (cleanItems.length === 0) return "";

  const htmlBox = renderMailTicketBoxHtml(cleanItems);

  const highCountNotice =
    cleanItems.length > 20
      ? `<p style="margin: 6px 0 0 0; font-size: 11px; font-style: italic; color: inherit;">Note: High volume (${cleanItems.length} tickets &gt; 20). Detailed breakdown attached in Excluded Insights Sheet (.xlsx).</p>`
      : "";

  return `<p style="font-weight: bold; font-size: 12pt; margin: 12px 0 4px 0;">${escapeMailHtml(title)}</p>${subtitle ? `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(subtitle)}</p>` : ""}${htmlBox}${highCountNotice}`;
}

function buildParentLinkedExceptionSection<
  T extends { ticket: string; parentWorkOrderId?: string; parentTicket?: string; parentId?: string; status?: string }
>(rows: T[]): MailSectionItem | null {
  const activeRows = rows.filter((r) => isActiveChildBlkRow(r));
  if (activeRows.length === 0) return null;

  const getParentLabel = (r: T): string => {
    const link = resolveParentLink(r.parentWorkOrderId ?? r.parentId, r.parentTicket);
    return link.parentIdentifier || "";
  };

  const subtitle =
    "The following ticket(s) are linked to a Parent / BLK ticket and cannot be cancelled individually:";
  const columns: MailTableColumn<T>[] = [
    { header: "PMS Ticket", mono: true, value: (r) => r.ticket },
    {
      header: "Linked BLK / Parent Ticket",
      mono: true,
      value: (r) => getParentLabel(r),
    },
  ];
  const postItemsText = activeRows
    .map(
      (r, idx) =>
        `${idx + 1}. PMS Ticket: ${r.ticket}\n   ↳ Linked BLK/Parent Ticket: ${getParentLabel(r)}`
    )
    .join("\n\n");
  const postItemsHtml = activeRows
    .map(
      (r, idx) =>
        `<p style="margin: 4px 0 6px 0;">${idx + 1}. PMS Ticket: <strong>${escapeMailHtml(r.ticket)}</strong><br/>&nbsp;&nbsp;&nbsp;↳ Linked BLK/Parent Ticket: <strong>${escapeMailHtml(getParentLabel(r))}</strong></p>`
    )
    .join("");
  return {
    title: `Parent / BLK Ticket Linked (Total: ${activeRows.length})`,
    subtitle,
    mailTextBody: `${subtitle}\n${renderMarkdownDataTable(activeRows, columns)}`,
    mailHtmlBody: `<p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">${escapeMailHtml(subtitle)}</p>${renderMailDataTable(activeRows, columns)}`,
    postTextBody: `${subtitle}\n${postItemsText}`,
    postHtmlBody: `<p style="margin: 4px 0 6px 0;">${escapeMailHtml(subtitle)}</p>${postItemsHtml}`,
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
  exceptionSections?: MailSectionItem[];
  extraText?: string;
  extraHtml?: string;
  summaryTitle?: string;
  postBannerTitle?: string;
}): { mailText: string; mailHtml: string; postText: string; postHtml: string } {
  const {
    mailIntroText,
    mailIntroHtml,
    postIntroText,
    postIntroHtml,
    summaryRows,
    totalRow,
    postSummaryRows,
    exceptionSections = [],
    extraText = "",
    extraHtml = "",
    summaryTitle = "1. PMS Ticket Cancellation Summary",
    postBannerTitle = "PMS TICKET CANCELLATION – EXECUTION SUMMARY",
  } = options;

  const { mailTextTable, mailHtmlTable } = renderSummaryCountTables(summaryRows, totalRow);
  const exceptions = buildExceptionsBlock(exceptionSections, 2);

  const postTextSummary = [
    ...postSummaryRows.map((r) => `• ${r.label}: ${r.count}`),
    `• ${totalRow.label}: ${totalRow.count}`,
  ].join("\n");
  const postHtmlSummary = [
    ...postSummaryRows.map((r) => `• ${escapeMailHtml(r.label)}: <strong>${r.count}</strong>`),
    `• ${escapeMailHtml(totalRow.label)}: <strong>${totalRow.count}</strong>`,
  ].join("<br/>");

  const mailText = `Dear Team,\n\n${mailIntroText}\n\n${summaryTitle}\n\n${mailTextTable}${exceptions.exceptionsMailText}${extraText}`;

  const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">
  ${renderEmailHeader("Dear Team,")}
  <p style="margin: 0 0 10px 0;">${mailIntroHtml}</p>
  <p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">${escapeMailHtml(summaryTitle)}</p>
  ${mailHtmlTable}${exceptions.exceptionsMailHtml}${extraHtml}
</div>`;

  const postSummaryTitle = summaryTitle.toUpperCase();

  const postText = `📢 ${postBannerTitle}\n\n${postIntroText}\n\n━━━━━━━━━━━━━━━━━━━━\n${postSummaryTitle}\n\n${postTextSummary}${exceptions.exceptionsPostText}${extraText}`;

  const postHtml = `<p>📢 <strong>${escapeMailHtml(postBannerTitle)}</strong></p><p>${postIntroHtml}</p><p>━━━━━━━━━━━━━━━━━━━━</p><p><strong>${escapeMailHtml(postSummaryTitle)}</strong></p><p>${postHtmlSummary}</p>${exceptions.exceptionsPostHtml}${extraHtml}`;

  return { mailText, mailHtml, postText, postHtml };
}

function buildCcoCopyMetadata(totalCount: number) {
  return {
    mailIntroText: `This is to inform you that the NON PMS ticket cancellation process has been executed for CCO tickets (Total: ${totalCount} tickets).`,
    mailIntroHtml: `This is to inform you that the NON PMS ticket cancellation process has been executed for CCO tickets (Total: <strong>${totalCount} tickets</strong>).`,
    postIntroText: `This is to inform you that the NON PMS ticket cancellation process has been executed for CCO tickets (Total: ${totalCount} tickets).`,
    postIntroHtml: `This is to inform you that the NON PMS ticket cancellation process has been executed for CCO tickets (Total: <strong>${totalCount} tickets</strong>).`,
    summaryTitle: "1. NON PMS Ticket Cancellation Summary",
    postBannerTitle: "NON PMS TICKET CANCELLATION – EXECUTION SUMMARY",
  };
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

function isDummyParentValue(raw: string): boolean {
  const lower = raw.toLowerCase();
  return (
    !raw ||
    lower === "null" ||
    lower === "undefined" ||
    lower === "none" ||
    lower === "na" ||
    lower === "n/a" ||
    lower === "-" ||
    lower === "—" ||
    lower === "–" ||
    lower === "_" ||
    lower === "workorder" ||
    lower === "[workorder]" ||
    lower === "account" ||
    lower === "[account]" ||
    lower === "blank" ||
    lower === "unknown" ||
    lower === "false" ||
    lower === "true" ||
    /^0+$/.test(raw) ||
    /^0{15}(?:aaa)?$/i.test(raw) ||
    raw.toUpperCase().startsWith("02I")
  );
}

function cleanParentTicketValue(rawVal?: string | null): string | undefined {
  if (!rawVal) return undefined;
  const rawTicket = String(rawVal).trim();
  if (!rawTicket || /\s/.test(rawTicket) || !/\d/.test(rawTicket) || isEntityLockedError(rawTicket)) {
    return undefined;
  }
  const cleaned = cleanTicketToken(rawTicket);
  if (!cleaned || cleaned.length < 4 || isDummyParentValue(cleaned)) {
    return undefined;
  }
  return cleaned;
}

function cleanParentIdValue(rawVal?: string | null): string | undefined {
  if (!rawVal) return undefined;
  const raw = String(rawVal)
    .replace(/['"\s\u00A0\u200B\uFEFF[\]]+/g, "")
    .trim();
  if (!raw || raw.length < 5 || !/\d/.test(raw) || isEntityLockedError(raw) || isDummyParentValue(raw)) {
    return undefined;
  }
  return raw;
}

function resolveParentLink(
  parentWorkOrderId?: string | null,
  parentTicket?: string | null,
  parentWorkOrderRel?: string | null
): {
  hasParent: boolean;
  parentWorkOrderId?: string;
  parentTicket?: string;
  parentIdentifier?: string;
} {
  let cleanId = cleanParentIdValue(parentWorkOrderId);
  let cleanTicket = cleanParentTicketValue(parentTicket);

  if (parentWorkOrderRel && String(parentWorkOrderRel).trim()) {
    const relIdCandidate = cleanParentIdValue(parentWorkOrderRel);
    if (relIdCandidate && /^0WO/i.test(relIdCandidate) && SF_ID_REGEX.test(relIdCandidate)) {
      if (!cleanId) cleanId = relIdCandidate;
    } else {
      const relTicketCandidate = cleanParentTicketValue(parentWorkOrderRel);
      if (relTicketCandidate && !cleanTicket) {
        cleanTicket = relTicketCandidate;
      }
    }
  }

  // If cleanId was actually populated with a BLK/ticket string, keep ticket cleanly in parentTicket
  if (cleanId && !SF_ID_REGEX.test(cleanId) && !cleanTicket) {
    cleanTicket = cleanParentTicketValue(cleanId);
    if (cleanTicket && /^BLK/i.test(cleanTicket)) {
      cleanId = undefined;
    }
  }

  const parentIdentifier = cleanTicket || cleanId;
  return {
    hasParent: Boolean(parentIdentifier),
    parentWorkOrderId: cleanId,
    parentTicket: cleanTicket,
    parentIdentifier,
  };
}

/**
 * Smart heuristic to check if a Parent WorkOrder is present.
 * Inspects ParentWorkOrderId, ParentTicket (e.g. BLK... ticket), and optional ParentWorkOrder relation column.
 * Correctly distinguishes null/empty/dummy representations in Salesforce exports.
 */
export function isParentWorkOrderPresent(
  parentWorkOrderId?: string | null,
  parentTicket?: string | null,
  parentWorkOrderRel?: string | null
): { hasParent: boolean; parentIdentifier?: string } {
  const link = resolveParentLink(parentWorkOrderId, parentTicket, parentWorkOrderRel);
  return {
    hasParent: link.hasParent,
    parentIdentifier: link.parentIdentifier,
  };
}

function parseBooleanFlag(value?: string | null): boolean {
  if (!value) return false;
  const v = String(value).trim().toLowerCase();
  return v === "true" || v === "1" || v === "yes";
}

/**
 * Detects when FGR_Approved_Reject_For_CRBF__c indicates an active pending approval/lock.
 * Treats values like "Pending", "Pending Approval", or "Approval Pending" as record-locked.
 */
export function isFgrPendingValue(fgr?: string | null): boolean {
  if (!fgr) return false;
  const clean = String(fgr)
    .replace(/['"\s\u00A0\u200B\uFEFF]+/g, " ")
    .trim()
    .toLowerCase();
  if (!clean || clean.includes("not pending")) return false;
  return (
    clean === "pending" ||
    clean === "pending approval" ||
    clean === "approval pending" ||
    (clean.includes("pending") && !clean.includes("approved") && !clean.includes("rejected"))
  );
}

function collectTerminalParentKeys(
  rows: { ticket?: string; id?: string; status?: string }[]
): Set<string> {
  const keys = new Set<string>();
  for (const row of rows) {
    if (!isStatusCompletedOrCanceled(row.status).isCompletedOrCanceled) continue;
    const tkt = cleanTicketToken(row.ticket);
    if (tkt) keys.add(tkt);
    const rawId = (row.id || "").trim().toLowerCase();
    if (rawId && SF_ID_REGEX.test(rawId)) {
      keys.add(rawId);
      if (rawId.length >= 15) keys.add(rawId.substring(0, 15));
    }
  }
  return keys;
}

function isActiveChildBlkRow(
  row: { parentWorkOrderId?: string; parentId?: string; parentTicket?: string; status?: string },
  terminalParentKeys?: Set<string>
): boolean {
  const link = resolveParentLink(row.parentWorkOrderId ?? row.parentId, row.parentTicket);
  if (!link.hasParent) return false;
  if (isStatusCompletedOrCanceled(row.status).isCompletedOrCanceled) return false;
  if (terminalParentKeys && terminalParentKeys.size > 0) {
    if (link.parentTicket && terminalParentKeys.has(cleanTicketToken(link.parentTicket))) {
      return false;
    }
    if (link.parentWorkOrderId) {
      const idLower = link.parentWorkOrderId.trim().toLowerCase();
      if (
        terminalParentKeys.has(idLower) ||
        (idLower.length >= 15 && terminalParentKeys.has(idLower.substring(0, 15)))
      ) {
        return false;
      }
    }
  }
  return true;
}

interface CancellationHeaderColumnMap {
  ticketCol: number;
  groupCol: number;
  accountNameCol: number;
  idCol: number;
  assetIdCol: number;
  statusCol: number;
  fgrCol: number;
  parentWorkOrderIdCol: number;
  parentTicketCol: number;
  parentWorkOrderRelCol: number;
  isApprovalCol: number;
  isMrCol: number;
}

function createEmptyCancellationHeaderMap(): CancellationHeaderColumnMap {
  return {
    ticketCol: -1,
    groupCol: -1,
    accountNameCol: -1,
    idCol: -1,
    assetIdCol: -1,
    statusCol: -1,
    fgrCol: -1,
    parentWorkOrderIdCol: -1,
    parentTicketCol: -1,
    parentWorkOrderRelCol: -1,
    isApprovalCol: -1,
    isMrCol: -1,
  };
}

function mapCancellationHeaderColumns(
  lowerTokens: string[],
  current: CancellationHeaderColumnMap
): void {
  lowerTokens.forEach((token, idx) => {
    if (!token) return;
    if (
      token.includes("parentworkorder.ticket") ||
      (token.includes("parent") && (token.includes("ticket") || token.includes("casenumber") || token.includes("number")))
    ) {
      current.parentTicketCol = idx;
    } else if (
      token === "parentworkorderid" ||
      (token.includes("parent") && token.includes("id") && !token.includes("ticket") && !token.includes("asset"))
    ) {
      current.parentWorkOrderIdCol = idx;
    } else if (
      token === "parentworkorder" ||
      token === "parentworkorder.name" ||
      token === "parentworkorder__r" ||
      (token.includes("parent") && token.includes("workorder") && !token.includes("id") && !token.includes("ticket"))
    ) {
      current.parentWorkOrderRelCol = idx;
    } else if (
      token === "ticket_number_read_only__c" ||
      ((token.includes("ticket") || token.includes("casenumber") || token === "number") && !token.includes("parent"))
    ) {
      if (current.ticketCol === -1 || token === "ticket_number_read_only__c") {
        current.ticketCol = idx;
      }
    } else if (
      !token.includes("parent") &&
      (token === "account.group__c" ||
        token.includes("account.group") ||
        token === "group__c" ||
        token === "group" ||
        token.includes("group"))
    ) {
      if (
        current.groupCol === -1 ||
        token === "account.group__c" ||
        token.includes("account.group")
      ) {
        current.groupCol = idx;
      }
    } else if (token.includes("fgr_approved_reject") || token.includes("fgr") || token.includes("crbf")) {
      current.fgrCol = idx;
    } else if (token === "assetid" || token.includes("assetid")) {
      current.assetIdCol = idx;
    } else if (
      !token.includes("parent") &&
      !token.includes("group") &&
      !token.includes("id") &&
      (token.includes("account") || token.includes("customer"))
    ) {
      if (current.accountNameCol === -1 || token.includes(".name")) {
        current.accountNameCol = idx;
      }
    } else if (
      token === "id" ||
      token === "workorderid" ||
      (token.endsWith(".id") && !token.includes("parent") && !token.includes("asset"))
    ) {
      if (current.idCol === -1 || token === "id") {
        current.idCol = idx;
      }
    } else if (
      (token === "status" || token === "workorder.status" || token === "status__c") &&
      !token.includes("fgr") &&
      !token.includes("crbf") &&
      !token.includes("approval")
    ) {
      current.statusCol = idx;
    } else if (
      token === "is_approval_sent__c" ||
      token === "is_approval_send_c" ||
      token === "is_approval_sent" ||
      token === "is_approval_send" ||
      token.includes("approval_sent") ||
      token.includes("approval_send") ||
      token.includes("is_approval")
    ) {
      current.isApprovalCol = idx;
    } else if (
      token === "is_mr_created__c" ||
      token === "is_mr_created" ||
      token.includes("mr_created") ||
      token.includes("is_mr")
    ) {
      current.isMrCol = idx;
    }
  });
}

function splitCancellationLines(input: string): string[] {
  return input
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim().length > 0);
}

function isCancellationHeaderRow(
  rawTokens: string[],
  lowerTokens: string[],
  includeApprovalKeyword: boolean = false
): boolean {
  const firstRaw = (rawTokens[0] || "").trim();
  if (firstRaw.startsWith("[") && firstRaw.endsWith("]")) {
    return false;
  }
  const hasDataRecord = lowerTokens.some(
    (t) =>
      /^[a-z]\d{6,}$/i.test(t) ||
      /^blk\d{5,}$/i.test(t) ||
      /^0wo[a-z0-9]{12,15}$/i.test(t) ||
      /^02i[a-z0-9]{12,15}$/i.test(t) ||
      SF_ID_REGEX.test(t)
  );
  if (hasDataRecord) return false;
  return lowerTokens.some(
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
      (includeApprovalKeyword && t.includes("approval"))
  );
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

const SF_ID_REGEX = /^(?=.*\d)[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/;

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

  const lines = splitCancellationLines(input);
  const colMap = createEmptyCancellationHeaderMap();

  const records: NamoTicketItem[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Check if markdown table divider line (|---|---|)
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim())) {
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
    const isHeader = isCancellationHeaderRow(rawTokens, lowerTokens);

    if (isHeader) {
      if (colMap.ticketCol === -1) {
        mapCancellationHeaderColumns(lowerTokens, colMap);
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
    let parentWorkOrderRel = "";
    let isApprovalSent = false;
    let isMrCreated = false;

    if (colMap.ticketCol !== -1) {
      ticket = cleanTicketToken(rawTokens[colMap.ticketCol]);
      if (!ticket) continue;
      if (colMap.groupCol !== -1 && rawTokens[colMap.groupCol]) rawGroup = rawTokens[colMap.groupCol] || "";
      if (colMap.accountNameCol !== -1 && rawTokens[colMap.accountNameCol]) accountName = rawTokens[colMap.accountNameCol] || "";
      if (colMap.idCol !== -1 && rawTokens[colMap.idCol]) sfId = rawTokens[colMap.idCol] || "";
      if (colMap.fgrCol !== -1 && rawTokens[colMap.fgrCol]) fgr = rawTokens[colMap.fgrCol] || "";
      if (colMap.statusCol !== -1 && rawTokens[colMap.statusCol]) status = rawTokens[colMap.statusCol] || "";
      if (colMap.parentWorkOrderIdCol !== -1 && rawTokens[colMap.parentWorkOrderIdCol]) parentWorkOrderId = rawTokens[colMap.parentWorkOrderIdCol] || "";
      if (colMap.parentTicketCol !== -1 && rawTokens[colMap.parentTicketCol]) parentTicket = rawTokens[colMap.parentTicketCol] || "";
      if (colMap.parentWorkOrderRelCol !== -1 && rawTokens[colMap.parentWorkOrderRelCol]) parentWorkOrderRel = rawTokens[colMap.parentWorkOrderRelCol] || "";
      if (colMap.isApprovalCol !== -1 && rawTokens[colMap.isApprovalCol]) {
        isApprovalSent = parseBooleanFlag(rawTokens[colMap.isApprovalCol]);
      }
      if (colMap.isMrCol !== -1 && rawTokens[colMap.isMrCol]) {
        isMrCreated = parseBooleanFlag(rawTokens[colMap.isMrCol]);
      }
    } else {
      let firstBlkToken = "";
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
          (/^BLK\d+$/i.test(ct) || (upper.startsWith("BLK") && upper.length >= 5))
        ) {
          if (!firstBlkToken) firstBlkToken = ct;
          if (!parentTicket) parentTicket = ct;
        } else if (
          !hasSpaces &&
          hasDigits &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) ||
            (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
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

      if (!ticket && firstBlkToken) {
        ticket = firstBlkToken;
        if (parentTicket === firstBlkToken) parentTicket = "";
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

    // Smart heuristic check for Parent WorkOrder (checks ParentWorkOrderId, ParentTicket, and ParentWorkOrder relation column)
    const parentCheck = resolveParentLink(parentWorkOrderId, parentTicket, parentWorkOrderRel);

    // Smart heuristic check for Status (checks completed, canceled, closed, etc., while preserving cancellation requested)
    const statusCheck = isStatusCompletedOrCanceled(status);

    // Condition 1: Must be PMS ticket starting with 'A'
    const isAutoPms = ticket.toUpperCase().startsWith("A");

    // Condition 2: Group classification (NAMO vs NON-NAMO vs UNCLASSIFIED)
    const { category, normalizedGroup } = classifyNamoAccountGroup(rawGroup);

    // Determine eligibility and skip reason for NAMO cancellation
    let isEligible = false;
    let skipReason: string | undefined = undefined;

    const isFgrPending = isFgrPendingValue(fgr);
    const isEntityLocked =
      isEntityLockedError(status) ||
      isEntityLockedError(line) ||
      rawTokens.some(isEntityLockedError);
    const isLocked = isEntityLocked || isApprovalSent || isFgrPending;

    if (isLocked || isApprovalSent) {
      isEligible = false;
      skipReason =
        isFgrPending && !isEntityLocked && !isApprovalSent
          ? "Approval Pending (Record Locked - FGR Pending)"
          : "Approval Pending (Record Locked in Salesforce)";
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
      skipReason = `Parent WorkOrder present (${parentCheck.parentIdentifier})`;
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
      accountGroupName: category === "UNCLASSIFIED" ? normalizedGroup : (rawGroup.trim() || normalizedGroup),
      accountGroupCategory: category,
      accountName: sanitizeAccountName(accountName),
      status: status || undefined,
      fgr: fgr || undefined,
      parentWorkOrderId: parentCheck.hasParent ? parentCheck.parentWorkOrderId : undefined,
      parentTicket: parentCheck.hasParent ? parentCheck.parentTicket : undefined,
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
  const terminalParentKeys = collectTerminalParentKeys(records);
  const allAutoPmsTickets = records.filter((r) => r.isAutoPms).map((r) => r.ticket);
  const namoCancellationTickets = records.filter(
    (r) =>
      r.isEligibleForCancellation &&
      r.isAutoPms &&
      r.accountGroupCategory === "NAMO" &&
      !r.isChild &&
      !isParentWorkOrderPresent(r.parentWorkOrderId, r.parentTicket).hasParent &&
      !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled &&
      !r.isLocked &&
      !r.isApprovalSent &&
      !r.isMrCreated
  );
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
    (r) => !r.isEligibleForCancellation && isActiveChildBlkRow(r, terminalParentKeys)
  );
  const completedOrCanceledTickets = records.filter(
    (r) => !r.isEligibleForCancellation && isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled
  );
  const canceledTickets = completedOrCanceledTickets.filter((r) => isStatusCanceled(r.status));
  const completedTickets = completedOrCanceledTickets.filter((r) => !isStatusCanceled(r.status));
  const unclassifiedTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      r.accountGroupCategory === "UNCLASSIFIED" &&
      Boolean(r.skipReason?.includes("Unverified"))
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
    const nonNamoTicketIds = nonNamoTickets.map((t) => t.ticket);
    const unclassifiedTicketIds = unclassifiedTickets.map((t) => t.ticket);
    const lines: string[] = [];
    if (nonNamoTicketIds.length > 0) {
      lines.push("NON-NAMO PMS Cancellation – Approval Requirement\n");
      lines.push("Cancellation of NON-NAMO PMS tickets requires the following mandatory approval:\n");
      lines.push("• RM Approval\n");
      lines.push(`The ${nonNamoTicketIds.length} NON-NAMO PMS tickets will remain pending until the required approval is obtained:\n`);
      lines.push(renderMailTicketBoxText(nonNamoTicketIds));
    }
    if (unclassifiedTicketIds.length > 0) {
      lines.push(
        `\nUnverified / Blank Group Tickets (${unclassifiedTicketIds.length}):\n• Status / Remarks: Unverified / Blank Group\n${renderMailTicketBoxText(unclassifiedTicketIds)}`
      );
    }
    nonNamoMailSegmentText = lines.join("\n");

    const nonNamoTktsStr = nonNamoTicketIds.join(", ");
    const unclassifiedTktsStr = unclassifiedTicketIds.join(", ");
    const nonNamoBoxHtml = renderMailTicketBoxHtml(nonNamoTicketIds);
    const unclassifiedBoxHtml =
      unclassifiedTicketIds.length > 0
        ? `<p style="font-weight: bold; font-size: 12pt; margin: 12px 0 4px 0;">Unverified / Blank Group Tickets (${unclassifiedTicketIds.length})</p><p style="margin: 2px 0 6px 0; font-size: 12px; color: inherit;">• <strong>Status / Remarks:</strong> Unverified / Blank Group</p>${renderMailTicketBoxHtml(unclassifiedTicketIds)}`
        : "";

    nonNamoMailSegmentHtml = `${nonNamoTicketIds.length > 0 ? `<p style="font-weight: bold; font-size: 12pt; margin: 16px 0 6px 0;">NON-NAMO PMS Cancellation – Approval Requirement</p>
  <p style="margin: 0 0 6px 0;">Cancellation of NON-NAMO PMS tickets requires the following mandatory approval:</p>
  <ul style="list-style-type: disc; margin: 0 0 8px 20px; padding: 0;">
    <li>RM Approval</li>
  </ul>
  <p style="margin: 0 0 6px 0;">The <strong>${nonNamoTicketIds.length} NON-NAMO PMS tickets</strong> will remain pending until the required approval is obtained:</p>
  ${nonNamoBoxHtml}` : ""}${unclassifiedBoxHtml}`;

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

      const exceptionSections = buildStandardExceptionSections({
        mrTickets: mrCreatedTickets.map((t) => t.ticket),
        parentRows: parentWorkOrderTickets,
        lockedTickets: approvalPendingTickets.filter((t) => t.isLocked).map((t) => t.ticket),
        approvalSentTickets: approvalPendingTickets.filter((t) => !t.isLocked).map((t) => t.ticket),
        oppositeGroup: {
          label: "NON-NAMO",
          tickets: nonNamoTickets.map((t) => t.ticket),
        },
        unclassifiedTickets: unclassifiedTickets.map((t) => t.ticket),
        nonPmsTickets: nonAutoPmsTickets,
        canceledTickets: canceledTickets.map((t) => t.ticket),
        completedTickets: completedTickets.map((t) => t.ticket),
      });

      const assembled = assembleCancellationOutputs({
        mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: ${total} tickets).`,
        mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        postIntroText: `Cancellation has been processed for NAMO tickets (Total: ${total} tickets).`,
        postIntroHtml: `Cancellation has been processed for NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        summaryRows,
        totalRow: { label: "Total Tickets Processed", count: total },
        postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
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

  const lines = splitCancellationLines(input);
  const colMap = createEmptyCancellationHeaderMap();

  const records: NonNamoTicketItem[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Check if markdown table divider line (|---|---|)
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim())) {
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
    const isHeader = isCancellationHeaderRow(rawTokens, lowerTokens);

    if (isHeader) {
      if (colMap.ticketCol === -1) {
        mapCancellationHeaderColumns(lowerTokens, colMap);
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
    let parentWorkOrderRel = "";
    let isApprovalSent = false;
    let isMrCreated = false;

    if (colMap.ticketCol !== -1) {
      ticket = cleanTicketToken(rawTokens[colMap.ticketCol]);
      if (!ticket) continue;
      if (colMap.groupCol !== -1 && rawTokens[colMap.groupCol]) rawGroup = rawTokens[colMap.groupCol] || "";
      if (colMap.accountNameCol !== -1 && rawTokens[colMap.accountNameCol]) accountName = rawTokens[colMap.accountNameCol] || "";
      if (colMap.idCol !== -1 && rawTokens[colMap.idCol]) sfId = rawTokens[colMap.idCol] || "";
      if (colMap.fgrCol !== -1 && rawTokens[colMap.fgrCol]) fgr = rawTokens[colMap.fgrCol] || "";
      if (colMap.statusCol !== -1 && rawTokens[colMap.statusCol]) status = rawTokens[colMap.statusCol] || "";
      if (colMap.parentWorkOrderIdCol !== -1 && rawTokens[colMap.parentWorkOrderIdCol]) parentWorkOrderId = rawTokens[colMap.parentWorkOrderIdCol] || "";
      if (colMap.parentTicketCol !== -1 && rawTokens[colMap.parentTicketCol]) parentTicket = rawTokens[colMap.parentTicketCol] || "";
      if (colMap.parentWorkOrderRelCol !== -1 && rawTokens[colMap.parentWorkOrderRelCol]) parentWorkOrderRel = rawTokens[colMap.parentWorkOrderRelCol] || "";
      if (colMap.isApprovalCol !== -1 && rawTokens[colMap.isApprovalCol]) {
        isApprovalSent = parseBooleanFlag(rawTokens[colMap.isApprovalCol]);
      }
      if (colMap.isMrCol !== -1 && rawTokens[colMap.isMrCol]) {
        isMrCreated = parseBooleanFlag(rawTokens[colMap.isMrCol]);
      }
    } else {
      let firstBlkToken = "";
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
          (/^BLK\d+$/i.test(ct) || (upper.startsWith("BLK") && upper.length >= 5))
        ) {
          if (!firstBlkToken) firstBlkToken = ct;
          if (!parentTicket) parentTicket = ct;
        } else if (
          !hasSpaces &&
          hasDigits &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) ||
            (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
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

      if (!ticket && firstBlkToken) {
        ticket = firstBlkToken;
        if (parentTicket === firstBlkToken) parentTicket = "";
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

    // Smart heuristic check for Parent WorkOrder (checks ParentWorkOrderId, ParentTicket, and ParentWorkOrder relation column)
    const parentCheck = resolveParentLink(parentWorkOrderId, parentTicket, parentWorkOrderRel);

    // Smart heuristic check for Status (checks completed, canceled, closed, etc., while preserving cancellation requested)
    const statusCheck = isStatusCompletedOrCanceled(status);

    // Condition 1: Must be PMS ticket starting with 'A'
    const isAutoPms = ticket.toUpperCase().startsWith("A");

    // Condition 2: Group classification
    const { category, normalizedGroup } = classifyNamoAccountGroup(rawGroup);

    // Determine eligibility and skip reason
    let isEligible = false;
    let skipReason: string | undefined = undefined;

    const isFgrPending = isFgrPendingValue(fgr);
    const isEntityLocked =
      isEntityLockedError(status) ||
      isEntityLockedError(line) ||
      rawTokens.some(isEntityLockedError);
    const isLocked = isEntityLocked || isApprovalSent || isFgrPending;

    if (isLocked || isApprovalSent) {
      isEligible = false;
      skipReason =
        isFgrPending && !isEntityLocked && !isApprovalSent
          ? "Approval Pending (Record Locked - FGR Pending)"
          : "Approval Pending (Record Locked in Salesforce)";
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
      skipReason = `Parent WorkOrder present (${parentCheck.parentIdentifier})`;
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
      accountGroupName: category === "UNCLASSIFIED" ? normalizedGroup : (rawGroup.trim() || normalizedGroup),
      accountGroupCategory: category,
      accountName: sanitizeAccountName(accountName),
      status: status || undefined,
      fgr: fgr || undefined,
      parentWorkOrderId: parentCheck.hasParent ? parentCheck.parentWorkOrderId : undefined,
      parentTicket: parentCheck.hasParent ? parentCheck.parentTicket : undefined,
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
  const terminalParentKeys = collectTerminalParentKeys(records);
  const allAutoPmsTickets = records.filter((r) => r.isAutoPms).map((r) => r.ticket);
  const nonNamoCancellationTickets = records.filter(
    (r) =>
      r.isEligibleForCancellation &&
      r.isAutoPms &&
      r.accountGroupCategory === "NON-NAMO" &&
      !r.isChild &&
      !isParentWorkOrderPresent(r.parentWorkOrderId, r.parentTicket).hasParent &&
      !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled &&
      !r.isLocked &&
      !r.isApprovalSent &&
      !r.isMrCreated
  );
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
    (r) => !r.isEligibleForCancellation && isActiveChildBlkRow(r, terminalParentKeys)
  );
  const completedOrCanceledTickets = records.filter(
    (r) => !r.isEligibleForCancellation && isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled
  );
  const canceledTickets = completedOrCanceledTickets.filter((r) => isStatusCanceled(r.status));
  const completedTickets = completedOrCanceledTickets.filter((r) => !isStatusCanceled(r.status));
  const unclassifiedTickets = records.filter(
    (r) =>
      !r.isEligibleForCancellation &&
      r.accountGroupCategory === "UNCLASSIFIED" &&
      Boolean(r.skipReason?.includes("Unverified"))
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

      const exceptionSections = buildStandardExceptionSections({
        mrTickets: mrCreatedTickets.map((t) => t.ticket),
        parentRows: parentWorkOrderTickets,
        lockedTickets: approvalPendingTickets.filter((t) => t.isLocked).map((t) => t.ticket),
        approvalSentTickets: approvalPendingTickets.filter((t) => !t.isLocked).map((t) => t.ticket),
        oppositeGroup: {
          label: "NAMO",
          tickets: namoTickets.map((t) => t.ticket),
        },
        unclassifiedTickets: unclassifiedTickets.map((t) => t.ticket),
        nonPmsTickets: nonAutoPmsTickets,
        canceledTickets: canceledTickets.map((t) => t.ticket),
        completedTickets: completedTickets.map((t) => t.ticket),
      });

      const assembled = assembleCancellationOutputs({
        mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total: ${total} tickets).`,
        mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        postIntroText: `Cancellation has been processed for NON-NAMO tickets (Total: ${total} tickets).`,
        postIntroHtml: `Cancellation has been processed for NON-NAMO tickets (Total: <strong>${total} tickets</strong>).`,
        summaryRows,
        totalRow: { label: "Total Tickets Processed", count: total },
        postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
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

  const lines = splitCancellationLines(input);
  const colMap = createEmptyCancellationHeaderMap();

  const records: CcoTicketItem[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Check if markdown table divider line (|---|---|)
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim())) {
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
    const isHeader = isCancellationHeaderRow(rawTokens, lowerTokens);

    if (isHeader) {
      if (colMap.ticketCol === -1) {
        mapCancellationHeaderColumns(lowerTokens, colMap);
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
    let parentWorkOrderRel = "";
    let isApprovalSent = false;
    let isMrCreated = false;

    if (colMap.ticketCol !== -1) {
      ticket = cleanTicketToken(rawTokens[colMap.ticketCol]);
      if (!ticket) continue;
      if (colMap.groupCol !== -1 && rawTokens[colMap.groupCol]) rawGroup = rawTokens[colMap.groupCol] || "";
      if (colMap.accountNameCol !== -1 && rawTokens[colMap.accountNameCol]) accountName = rawTokens[colMap.accountNameCol] || "";
      if (colMap.idCol !== -1 && rawTokens[colMap.idCol]) sfId = rawTokens[colMap.idCol] || "";
      if (colMap.fgrCol !== -1 && rawTokens[colMap.fgrCol]) fgr = rawTokens[colMap.fgrCol] || "";
      if (colMap.statusCol !== -1 && rawTokens[colMap.statusCol]) status = rawTokens[colMap.statusCol] || "";
      if (colMap.parentWorkOrderIdCol !== -1 && rawTokens[colMap.parentWorkOrderIdCol]) parentWorkOrderId = rawTokens[colMap.parentWorkOrderIdCol] || "";
      if (colMap.parentTicketCol !== -1 && rawTokens[colMap.parentTicketCol]) parentTicket = rawTokens[colMap.parentTicketCol] || "";
      if (colMap.parentWorkOrderRelCol !== -1 && rawTokens[colMap.parentWorkOrderRelCol]) parentWorkOrderRel = rawTokens[colMap.parentWorkOrderRelCol] || "";
      if (colMap.isApprovalCol !== -1 && rawTokens[colMap.isApprovalCol]) {
        isApprovalSent = parseBooleanFlag(rawTokens[colMap.isApprovalCol]);
      }
      if (colMap.isMrCol !== -1 && rawTokens[colMap.isMrCol]) {
        isMrCreated = parseBooleanFlag(rawTokens[colMap.isMrCol]);
      }
    } else {
      let firstBlkToken = "";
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
          (/^BLK\d+$/i.test(ct) || (upper.startsWith("BLK") && upper.length >= 5))
        ) {
          if (!firstBlkToken) firstBlkToken = ct;
          if (!parentTicket) parentTicket = ct;
        } else if (
          !hasSpaces &&
          hasDigits &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) ||
            (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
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

      if (!ticket && firstBlkToken) {
        ticket = firstBlkToken;
        if (parentTicket === firstBlkToken) parentTicket = "";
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

    const parentCheck = resolveParentLink(parentWorkOrderId, parentTicket, parentWorkOrderRel);
    const statusCheck = isStatusCompletedOrCanceled(status);
    const isAutoPms = ticket.toUpperCase().startsWith("A");

    let isEligible = false;
    let skipReason: string | undefined = undefined;

    const isFgrPending = isFgrPendingValue(fgr);
    const isEntityLocked =
      isEntityLockedError(status) ||
      isEntityLockedError(line) ||
      rawTokens.some(isEntityLockedError);
    const isLocked = isEntityLocked || isFgrPending;

    if (isAutoPms) {
      isEligible = false;
      skipReason = "Auto PMS ticket (Excluded from CCO Cancellation - requires approval)";
    } else if (isLocked || isApprovalSent) {
      isEligible = false;
      skipReason = isLocked
        ? isFgrPending && !isEntityLocked
          ? "Approval Pending (Record Locked - FGR Pending)"
          : "Approval Pending (Record Locked in Salesforce)"
        : "Approval Pending (Is_Approval_Sent is true)";
    } else if (isMrCreated) {
      isEligible = false;
      skipReason = "MR Raised (Material Request Created / Is_MR_Created is true)";
    } else if (statusCheck.isCompletedOrCanceled) {
      isEligible = false;
      skipReason = statusCheck.isCanceled
        ? `Status is '${statusCheck.cleanStatus}' (Already Canceled)`
        : `Status is '${statusCheck.cleanStatus}' (Already Completed)`;
    } else if (parentCheck.hasParent) {
      isEligible = false;
      skipReason = `Parent WorkOrder present (${parentCheck.parentIdentifier})`;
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
      parentWorkOrderId: parentCheck.hasParent ? parentCheck.parentWorkOrderId : undefined,
      parentTicket: parentCheck.hasParent ? parentCheck.parentTicket : undefined,
      isChild: parentCheck.hasParent,
      isEligibleForCancellation: isEligible,
      isAutoPms,
      skipReason,
      isApprovalSent: isApprovalSent || isFgrPending,
      isMrCreated,
      isLocked,
    });
  }

  const terminalParentKeys = collectTerminalParentKeys(records);
  const ccoCancellationTickets = records.filter(
    (r) =>
      r.isEligibleForCancellation &&
      !r.isAutoPms &&
      !r.isChild &&
      !isParentWorkOrderPresent(r.parentWorkOrderId, r.parentTicket).hasParent &&
      !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled &&
      !r.isLocked &&
      !r.isApprovalSent &&
      !r.isMrCreated
  );
  const autoPmsTickets = records.filter((r) => r.isAutoPms);
  const parentWorkOrderTickets = records.filter(
    (r) => !r.isEligibleForCancellation && isActiveChildBlkRow(r, terminalParentKeys)
  );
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

      const exceptionSections = buildStandardExceptionSections({
        mrTickets: mrCreatedTickets.map((t) => t.ticket),
        parentRows: parentWorkOrderTickets,
        lockedTickets: approvalPendingTickets.filter((t) => t.isLocked).map((t) => t.ticket),
        approvalSentTickets: approvalPendingTickets.filter((t) => !t.isLocked).map((t) => t.ticket),
        autoPmsTickets: autoPmsTickets.map((t) => t.ticket),
        canceledTickets: canceledTickets.map((t) => t.ticket),
        completedTickets: completedTickets.map((t) => t.ticket),
      });

      const assembled = assembleCancellationOutputs({
        ...buildCcoCopyMetadata(total),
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

  const lines = splitCancellationLines(input);
  const colMap = createEmptyCancellationHeaderMap();

  const records: AccountCheckRow[] = [];
  const seenTickets = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (/^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim())) continue;
    const tokens = parseDelimitedLine(line);
    const lowerTokens = tokens.map((t) => (t || "").toLowerCase().replace(/[^a-z0-9_.]/g, ""));
    const isHeader = isCancellationHeaderRow(tokens, lowerTokens, true);

    if (isHeader) {
      if (colMap.ticketCol === -1) {
        mapCancellationHeaderColumns(lowerTokens, colMap);
      }
      continue;
    }

    if (tokens.length < 2) continue;

    let id = "";
    let ticket = "";
    let parentId = "";
    let parentTicket = "";
    let parentWorkOrderRel = "";
    let isApprovalSent = false;
    let isMrCreated = false;
    let accountGroup = "";
    let fgr = "";
    let assetId = "";
    let status = "";

    if (colMap.ticketCol !== -1 || colMap.idCol !== -1) {
      id = colMap.idCol !== -1 ? (tokens[colMap.idCol] || "") : "";
      ticket = colMap.ticketCol !== -1 ? cleanTicketToken(tokens[colMap.ticketCol] || "") : "";
      parentId = colMap.parentWorkOrderIdCol !== -1 ? (tokens[colMap.parentWorkOrderIdCol] || "") : "";
      parentTicket = colMap.parentTicketCol !== -1 ? (tokens[colMap.parentTicketCol] || "") : "";
      parentWorkOrderRel = colMap.parentWorkOrderRelCol !== -1 ? (tokens[colMap.parentWorkOrderRelCol] || "") : "";
      isApprovalSent =
        colMap.isApprovalCol !== -1 ? parseBooleanFlag(tokens[colMap.isApprovalCol]) : false;
      isMrCreated =
        colMap.isMrCol !== -1 ? parseBooleanFlag(tokens[colMap.isMrCol]) : false;
      accountGroup = colMap.groupCol !== -1 ? (tokens[colMap.groupCol] || "") : "";
      fgr = colMap.fgrCol !== -1 ? (tokens[colMap.fgrCol] || "") : "";
      assetId = colMap.assetIdCol !== -1 ? (tokens[colMap.assetIdCol] || "") : "";
      status = colMap.statusCol !== -1 ? (tokens[colMap.statusCol] || "") : "";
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
      let firstBlkToken = "";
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
          (/^BLK\d+$/i.test(ct) || (upper.startsWith("BLK") && upper.length >= 5))
        ) {
          if (!firstBlkToken) firstBlkToken = ct;
          if (!parentTicket) parentTicket = ct;
        } else if (
          !/\s/.test(tok.trim()) &&
          /\d/.test(tok) &&
          (/^[A-Za-z]\d{6,}$/i.test(ct) || (/^[A-Za-z0-9_-]{7,}$/.test(ct) && !SF_ID_REGEX.test(ct)))
        ) {
          if (!ticket) {
            ticket = ct;
          } else if (!parentTicket) {
            parentTicket = ct;
          }
        } else if (SF_ID_REGEX.test(tok.replace(/['"]/g, "").trim())) {
          const cleanId = tok.replace(/['"]/g, "").trim();
          if (cleanId.toUpperCase().startsWith("0WO")) {
            if (!id) id = cleanId;
            else if (!parentId) parentId = cleanId;
          }
        } else if (
          upper.includes("NAMO") ||
          upper === "CPSD" ||
          upper === "CORPORATE" ||
          upper === "RETAIL" ||
          upper === "ENTERPRISE" ||
          upper === "GOVERNMENT" ||
          upper === "UCPG" ||
          upper === "CCO"
        ) {
          if (!accountGroup) accountGroup = tok.trim();
        } else if (
          !status &&
          (upper === "ACCEPTED" ||
            upper === "COMPLETED" ||
            upper === "AUTO-COMPLETED" ||
            upper === "AUTO COMPLETED" ||
            upper === "CLOSED" ||
            upper === "RESOLVED" ||
            upper === "CANCELED" ||
            upper === "CANCELLED" ||
            upper === "CANCELLATION REQUESTED" ||
            upper === "CANCEL REQUESTED" ||
            upper === "IN PROGRESS" ||
            upper === "ON HOLD" ||
            upper === "PENDING" ||
            upper === "PENDING APPROVAL" ||
            upper === "BUNDLED" ||
            upper === "NEW" ||
            upper === "OPEN")
        ) {
          status = tok.trim();
        }
      }
      if (!ticket && firstBlkToken) {
        ticket = firstBlkToken;
        if (parentTicket === firstBlkToken) parentTicket = "";
      }
    }

    if (!ticket && !id) continue;

    const key = ticket || id;
    if (seenTickets.has(key)) continue;
    seenTickets.add(key);

    const { category: accountGroupCategory, normalizedGroup } = classifyNamoAccountGroup(accountGroup);
    const parentLink = resolveParentLink(parentId, parentTicket, parentWorkOrderRel);
    const isChild = parentLink.hasParent;
    const isParent = !isChild;
    const isPms = ticket ? ticket.toUpperCase().startsWith("A") : false;

    const isFgrPending = isFgrPendingValue(fgr);
    const isApprovalSentEffective = isApprovalSent || isFgrPending;

    records.push({
      id,
      ticket,
      parentId: isChild ? (parentLink.parentWorkOrderId || "") : "",
      parentTicket: isChild ? (parentLink.parentTicket || "") : "",
      isApprovalSent: isApprovalSentEffective,
      isMrCreated,
      isLocked: isApprovalSentEffective || isEntityLockedError(status),
      accountGroup: accountGroupCategory === "UNCLASSIFIED" ? normalizedGroup : (accountGroup.trim() || normalizedGroup),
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
        isFgrPendingValue(r.fgr) ||
        isEntityLockedError(r.status) ||
        r.status?.toLowerCase().includes("locked")
    )
    .map((r) => r.ticket)
    .filter(Boolean);

  const recordLockedTickets = Array.from(
    new Set([...cleanedLockedTickets, ...lockedRowTickets])
  );

  // 4. Approval Pending tickets (Is_Approval_Sent__c is true, excluding record-locked)
  const approvalSentTickets = allRows
    .filter(
      (r) =>
        (r.isApprovalSent || r.status?.toLowerCase().includes("approval")) &&
        !recordLockedTickets.includes(r.ticket)
    )
    .map((r) => r.ticket)
    .filter(Boolean);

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
        isFgrPendingValue(row.fgr) ||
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

  const recordLockedCount = recordLockedTickets.length;
  const approvalSentCount = approvalSentTickets.length;
  const failedCount = cleanedFailedTickets.length;

  // 6. MR Raised
  const mrRaisedRows = allRows.filter((r) => r.isMrCreated);
  const mrRaisedCount = mrRaisedRows.length;
  const mrRaisedTickets = mrRaisedRows.map((r) => r.ticket).filter(Boolean);

  // 7. Parent Ticket Present / Linked (active non-terminal rows with verified BLK/Parent identifier)
  const terminalParentKeys = collectTerminalParentKeys(allRows);
  const hasAnyParentLink = (r: AccountCheckRow) =>
    resolveParentLink(r.parentId, r.parentTicket).hasParent;
  const parentLinkedRows = allRows.filter((r) => isActiveChildBlkRow(r, terminalParentKeys));
  const parentTicketCount = parentLinkedRows.length;

  // 8. Already Canceled & Already Completed Tickets (includes terminal BLK-linked rows so they appear accurately here, never in Child-BLK table)
  const canceledRows = allRows.filter((r) => isStatusCanceled(r.status));
  const canceledCount = canceledRows.length;
  const canceledTickets = canceledRows.map((r) => r.ticket).filter(Boolean);

  const completedRows = allRows.filter((r) => isStatusCompleted(r.status));
  const completedCount = completedRows.length;
  const completedTickets = completedRows.map((r) => r.ticket).filter(Boolean);

  // 8b. Unclassified / Blank Group PMS Tickets (only genuinely blank/unknown active PMS tickets held for verification — never double-count terminal, MR, approval, locked, or BLK-linked rows)
  const unclassifiedTickets = pmsRows
    .filter(
      (r) =>
        r.accountGroupCategory === "UNCLASSIFIED" &&
        !recordLockedTickets.includes(r.ticket) &&
        !approvalSentTickets.includes(r.ticket) &&
        !r.isMrCreated &&
        !hasAnyParentLink(r) &&
        !r.isChild &&
        !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled
    )
    .map((r) => r.ticket)
    .filter(Boolean);

  // 9. Uncancelled target-group calculation (ZERO-TOLERANCE: never count any BLK/Parent-linked, Completed, Canceled, MR, Approval, or Failed ticket as cancelled)
  const targetRows = mode === "NON-NAMO" ? nonNamoRows : namoRows;
  const uncancelledSet = new Set<string>();
  for (const r of targetRows) {
    const t = r.ticket;
    const isLocked = recordLockedTickets.includes(t);
    const isApproval = approvalSentTickets.includes(t);
    const isFailed = cleanedFailedTickets.includes(t);
    const isMr = r.isMrCreated;
    const isTerminal = isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled;

    if (isLocked || isApproval || isFailed || isMr || hasAnyParentLink(r) || r.isChild || isTerminal) {
      uncancelledSet.add(t);
    }
  }
  for (const t of cleanedFailedTickets) {
    const r = allRows.find((row) => row.ticket === t);
    if (!r || (r.isPms && r.accountGroupCategory === mode)) {
      uncancelledSet.add(t);
    }
  }
  for (const t of recordLockedTickets) {
    const r = allRows.find((row) => row.ticket === t);
    if (!r || (r.isPms && r.accountGroupCategory === mode)) {
      uncancelledSet.add(t);
    }
  }

  const targetTotal = mode === "NON-NAMO" ? totalNonNamo : totalNamo;
  const successfullyCancelled = Math.max(0, targetTotal - uncancelledSet.size);

  const modeLabel = mode === "NON-NAMO" ? "Non-NAMO" : "NAMO";

  // 10. Active Exception Categories (All pending/excluded categories under Section 2; approval tickets unified in one box)
  const activeExceptions = buildStandardExceptionSections({
    mrTickets: mrRaisedTickets,
    parentRows: parentLinkedRows,
    lockedTickets: recordLockedTickets,
    approvalSentTickets,
    oppositeGroup:
      mode === "NON-NAMO"
        ? { label: "NAMO", tickets: namoTickets }
        : { label: "NON-NAMO", tickets: nonNamoTickets },
    failedTickets: cleanedFailedTickets,
    failedModeLabel: `${modeLabel} PMS`,
    unclassifiedTickets,
    nonPmsTickets,
    canceledTickets,
    completedTickets,
  });

  // 11. Summary Table Rows (Clean neutral styling, zero multi-colored rows)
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
  if (canceledCount > 0) summaryRows.push({ label: "Already Canceled", count: canceledCount });
  if (completedCount > 0) summaryRows.push({ label: "Already Completed", count: completedCount });
  if (unclassifiedTickets.length > 0) summaryRows.push({ label: "Blank / Unknown Account Group", count: unclassifiedTickets.length });

  return assembleCancellationOutputs({
    mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for a total of ${totalTickets} tickets.`,
    mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for a total of <strong>${totalTickets} tickets</strong>.`,
    postIntroText: `The PMS ticket cancellation process has been executed for a total of ${totalTickets} tickets.`,
    postIntroHtml: `The PMS ticket cancellation process has been executed for a total of <strong>${totalTickets} tickets</strong>.`,
    summaryRows,
    totalRow: { label: "Total Tickets Processed", count: totalTickets },
    postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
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

  const lockedTickets = [...parsedFailed.lockedTickets];
  const otherFailedTickets = [...parsedFailed.otherFailedTickets];
  const allFailedTickets = [...parsedFailed.allFailedTickets];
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
            isParent: !r.isChild,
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
          parentCount: nonNamoResult.allRecords.filter((r: NonNamoTicketItem) => !r.isChild).length,
          childCount: nonNamoResult.allRecords.filter((r: NonNamoTicketItem) => Boolean(r.isChild)).length,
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

    const lockedSet = new Set([
      ...lockedTickets,
      ...namoResult.approvalPendingTickets.filter((t) => t.isLocked).map((t) => t.ticket),
    ]);
    const exceptionSections = buildStandardExceptionSections({
      mrTickets: (namoResult.mrCreatedTickets || []).map((t) => t.ticket),
      parentRows: namoResult.parentWorkOrderTickets || [],
      lockedTickets: unifiedApprovalPending.filter((t) => lockedSet.has(t)),
      approvalSentTickets: unifiedApprovalPending.filter((t) => !lockedSet.has(t)),
      oppositeGroup: {
        label: "NON-NAMO",
        tickets: (namoResult.nonNamoTickets || []).map((t) => t.ticket),
      },
      failedTickets: cleanOtherFailedTickets,
      failedModeLabel: "NAMO PMS",
      unclassifiedTickets: (namoResult.unclassifiedTickets || []).map((t) => t.ticket),
      nonPmsTickets: namoResult.nonAutoPmsTickets,
      canceledTickets: namoCanceled.map((t) => t.ticket),
      completedTickets: namoCompleted.map((t) => t.ticket),
    });

    return assembleCancellationOutputs({
      mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: ${totalNamo} tickets).`,
      mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NAMO tickets (Total: <strong>${totalNamo} tickets</strong>).`,
      postIntroText: `Cancellation has been processed for NAMO tickets (Total: ${totalNamo} tickets).`,
      postIntroHtml: `Cancellation has been processed for NAMO tickets (Total: <strong>${totalNamo} tickets</strong>).`,
      summaryRows,
      totalRow: { label: "Total Tickets Processed", count: totalNamo },
      postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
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
            isParent: !r.isChild,
            isChild: Boolean(r.isChild),
            isPms: r.isAutoPms,
            isApprovalSent: Boolean(r.isApprovalSent),
            isMrCreated: Boolean(r.isMrCreated),
            isLocked: r.isLocked,
          })),
          namoCount: namoResult.namoCancellationTickets.length,
          nonNamoCount: namoResult.nonNamoTickets.length,
          unclassifiedGroupCount: namoResult.unclassifiedTickets.length,
          parentCount: namoResult.allRecords.filter((r: NamoTicketItem) => !r.isChild).length,
          childCount: namoResult.allRecords.filter((r: NamoTicketItem) => Boolean(r.isChild)).length,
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

    const lockedSet = new Set([
      ...lockedTickets,
      ...nonNamoResult.approvalPendingTickets.filter((t) => t.isLocked).map((t) => t.ticket),
    ]);
    const exceptionSections = buildStandardExceptionSections({
      mrTickets: (nonNamoResult.mrCreatedTickets || []).map((t) => t.ticket),
      parentRows: nonNamoResult.parentWorkOrderTickets || [],
      lockedTickets: unifiedApprovalPending.filter((t) => lockedSet.has(t)),
      approvalSentTickets: unifiedApprovalPending.filter((t) => !lockedSet.has(t)),
      oppositeGroup: {
        label: "NAMO",
        tickets: (nonNamoResult.namoTickets || []).map((t) => t.ticket),
      },
      failedTickets: cleanOtherFailedTickets,
      failedModeLabel: "NON-NAMO PMS",
      unclassifiedTickets: (nonNamoResult.unclassifiedTickets || []).map((t) => t.ticket),
      nonPmsTickets: nonNamoResult.nonAutoPmsTickets,
      canceledTickets: nonNamoCanceled.map((t) => t.ticket),
      completedTickets: nonNamoCompleted.map((t) => t.ticket),
    });

    return assembleCancellationOutputs({
      mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total Auto PMS: ${totalAuto} tickets).`,
      mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for NON-NAMO tickets (Total Auto PMS: <strong>${totalAuto} tickets</strong>).`,
      postIntroText: `Cancellation has been processed for NON-NAMO tickets (Total Auto PMS: ${totalAuto} tickets).`,
      postIntroHtml: `Cancellation has been processed for NON-NAMO tickets (Total Auto PMS: <strong>${totalAuto} tickets</strong>).`,
      summaryRows,
      totalRow: { label: "Total Tickets Processed", count: nonNamoResult.allRecords.length || totalAuto },
      postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
      exceptionSections,
    });
  }

  // 3.5 CCO Cancellation Mode (with rich CCO classification result)
  const parsedExtraAutoPmsRows =
    cancellationType === "CCO" ? parseAutoPmsApprovalSegment(trimmedApprovalExtra) : [];
  const effectiveExtraText = parsedExtraAutoPmsRows.length > 0 ? "" : approvalExtraBlock;
  const effectiveExtraHtml = parsedExtraAutoPmsRows.length > 0 ? "" : approvalExtraHtmlBlock;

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

    const mergedAutoPmsRows = mergeAutoPmsRows(
      (ccoResult.autoPmsTickets || []).map((t: CcoTicketItem) => t.ticket),
      parsedExtraAutoPmsRows
    );
    const ccoRecordTicketSet = new Set(ccoResult.allRecords.map((r: CcoTicketItem) => r.ticket));
    const extraAutoPmsOnlyCount = mergedAutoPmsRows.filter((r) => !ccoRecordTicketSet.has(r.ticket)).length;
    const baseCcoCount =
      ccoResult.allRecords.length > 0
        ? ccoResult.allRecords.length
        : totalTickets || (ccoResult.allTickets.length ?? 0);
    const totalCco = baseCcoCount + extraAutoPmsOnlyCount;

    if (
      totalFailedCount === 0 &&
      unifiedApprovalPendingCount === 0 &&
      ccoResult.allSkippedTickets.length === 0 &&
      mergedAutoPmsRows.length === 0
    ) {
      const mailText = `Dear Team,\n\nCancellation has been done successfully.\n\nTotal Tickets: ${totalCco}${effectiveExtraText}`;
      const postText = `@taguser \nCancellation has been done successfully.\n\nTotal Tickets: ${totalCco}${effectiveExtraText}`;
      const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${totalCco}</p>${effectiveExtraHtml}</div>`;
      const postHtml = `<p>@taguser </p><p>Cancellation has been done successfully.</p><p>Total Tickets: ${totalCco}</p>${effectiveExtraHtml}`;
      return { mailText, mailHtml, postText, postHtml };
    }

    const ccoCanceled = ccoResult.canceledTickets || ccoResult.completedOrCanceledTickets.filter((t) => isStatusCanceled(t.status));
    const ccoCompleted = ccoResult.completedTickets || ccoResult.completedOrCanceledTickets.filter((t) => !isStatusCanceled(t.status));
    const cancelledCcoCount =
      totalFailedCount === 0 && unifiedApprovalPendingCount === 0
        ? ccoResult.ccoCancellationTickets.length
        : successCount;
    const summaryRows: SummaryCountRow[] = [];
    if (cancelledCcoCount > 0) summaryRows.push({ label: "Cancelled (CCO)", count: cancelledCcoCount, boldLabel: true });
    if (unifiedApprovalPendingCount > 0) summaryRows.push({ label: "Approval Pending", count: unifiedApprovalPendingCount, boldLabel: true });
    if (cleanOtherFailedCount > 0) summaryRows.push({ label: "Failed CCO Tickets", count: cleanOtherFailedCount, boldLabel: true });
    if (mergedAutoPmsRows.length > 0) summaryRows.push({ label: "Auto PMS Tickets (Requires Approval)", count: mergedAutoPmsRows.length });
    if (ccoResult.mrCreatedTickets && ccoResult.mrCreatedTickets.length > 0) summaryRows.push({ label: "MR Raised", count: ccoResult.mrCreatedTickets.length });
    if (ccoResult.parentWorkOrderTickets.length > 0) summaryRows.push({ label: "Parent Ticket Present", count: ccoResult.parentWorkOrderTickets.length });
    if (ccoCanceled.length > 0) summaryRows.push({ label: "Already Canceled", count: ccoCanceled.length });
    if (ccoCompleted.length > 0) summaryRows.push({ label: "Already Completed", count: ccoCompleted.length });

    const lockedSet = new Set([
      ...lockedTickets,
      ...ccoResult.approvalPendingTickets.filter((t: CcoTicketItem) => t.isLocked).map((t: CcoTicketItem) => t.ticket),
    ]);
    const exceptionSections = buildStandardExceptionSections({
      mrTickets: (ccoResult.mrCreatedTickets || []).map((t: CcoTicketItem) => t.ticket),
      parentRows: ccoResult.parentWorkOrderTickets || [],
      lockedTickets: unifiedApprovalPending.filter((t) => lockedSet.has(t)),
      approvalSentTickets: unifiedApprovalPending.filter((t) => !lockedSet.has(t)),
      autoPmsRows: mergedAutoPmsRows,
      failedTickets: cleanOtherFailedTickets,
      failedModeLabel: "CCO",
      canceledTickets: ccoCanceled.map((t: CcoTicketItem) => t.ticket),
      completedTickets: ccoCompleted.map((t: CcoTicketItem) => t.ticket),
    });

    return assembleCancellationOutputs({
      ...buildCcoCopyMetadata(totalCco),
      summaryRows,
      totalRow: { label: "Total Tickets Processed", count: totalCco },
      postSummaryRows: summaryRows.map((r) => ({ label: r.label, count: r.count })),
      exceptionSections,
      extraText: effectiveExtraText,
      extraHtml: effectiveExtraHtml,
    });
  }

  // 4. CCO / Default Mode
  if (totalFailedCount === 0 && parsedExtraAutoPmsRows.length === 0) {
    const mailText = `Dear Team,\n\nCancellation has been done successfully.\n\nTotal Tickets: ${totalTickets}${effectiveExtraText}`;
    const postText = `@taguser \nCancellation has been done successfully.\n\nTotal Tickets: ${totalTickets}${effectiveExtraText}`;
    const mailHtml = `<div style="font-family: 'Aptos', Calibri, Arial, sans-serif; font-size: 12pt; line-height: 1.35; color: inherit;">${renderEmailHeader("Dear Team,")}<p style="margin: 0 0 10px 0;">Cancellation has been done successfully.</p><p style="margin: 0 0 10px 0;">Total Tickets: ${totalTickets}</p>${effectiveExtraHtml}</div>`;
    const postHtml = `<p>@taguser </p><p>Cancellation has been done successfully.</p><p>Total Tickets: ${totalTickets}</p>${effectiveExtraHtml}`;
    return { mailText, mailHtml, postText, postHtml };
  }

  const fallbackSummaryRows: SummaryCountRow[] = [];
  if (successCount > 0) fallbackSummaryRows.push({ label: cancellationType === "CCO" ? "Cancelled (CCO)" : "Cancelled Tickets", count: successCount, boldLabel: true });
  if (lockedTickets.length > 0) fallbackSummaryRows.push({ label: "Approval Pending", count: lockedTickets.length, boldLabel: true });
  if (otherFailedCount > 0) fallbackSummaryRows.push({ label: "Failed Tickets", count: otherFailedCount, boldLabel: true });
  if (parsedExtraAutoPmsRows.length > 0) fallbackSummaryRows.push({ label: "Auto PMS Tickets (Requires Approval)", count: parsedExtraAutoPmsRows.length });

  const fallbackExceptions = buildStandardExceptionSections({
    lockedTickets,
    autoPmsRows: parsedExtraAutoPmsRows,
    failedTickets: otherFailedTickets,
    failedModeLabel: cancellationType === "CCO" ? "CCO" : "",
  });

  const isCcoFallback = cancellationType === "CCO";

  return assembleCancellationOutputs({
    ...(isCcoFallback
      ? buildCcoCopyMetadata(totalTickets)
      : {
          mailIntroText: `This is to inform you that the PMS ticket cancellation process has been executed for a total of ${totalTickets} tickets.`,
          mailIntroHtml: `This is to inform you that the PMS ticket cancellation process has been executed for a total of <strong>${totalTickets} tickets</strong>.`,
          postIntroText: `Cancellation has been processed for a total of ${totalTickets} tickets.`,
          postIntroHtml: `Cancellation has been processed for a total of <strong>${totalTickets} tickets</strong>.`,
        }),
    summaryRows: fallbackSummaryRows,
    totalRow: { label: "Total Tickets Processed", count: totalTickets },
    postSummaryRows: fallbackSummaryRows.map((r) => ({ label: r.label, count: r.count })),
    exceptionSections: fallbackExceptions,
    extraText: effectiveExtraText,
    extraHtml: effectiveExtraHtml,
  });
}
