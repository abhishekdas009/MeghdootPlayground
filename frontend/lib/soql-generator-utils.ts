import {
  CASE_ID_REGEX,
  CHILD_DETAILS_COMPONENT_ID_HEADERS,
  CHILD_DETAILS_PARENT_ACCOUNT_ID_HEADERS,
  SALESFORCE_ID_REGEX,
  buildCSVRow,
  buildTSVRow,
  cleanHeader,
  cleanSalesforceId,
  cleanValue,
  getRowValue,
  getSalesforceRecordKey,
  hasAnyHeader,
  parseAccountResult,
  parseAssetResult,
  parseCSVLine,
  parseSOQLResultWithHeaders,
  type AssetTransferPair,
} from "./parsers";
import { isEntityLockedError } from "./cancellation-algo";

export interface Template {
  id: string;
  name: string;
  category: string;
  soql: string;
  favourite: boolean;
  type?: "normal" | "asset-transfer" | "child-details-to-parent" | "product-record-type-update";
  source?: "default" | "library";
  usageCount?: number;
}

export interface ChildDetailsParentTransformResult {
  output: string;
  sourceRows: number;
  returnedComponentCount: number;
  generatedRows: number;
  skippedRows: number;
  duplicateRows: number;
  unexpectedComponentRows: number;
  missingComponentIdRows: number;
  missingAssetIdRows: number;
  missingParentAccountIdRows: number;
  invalidAssetIdRows: number;
  invalidParentAccountIdRows: number;
  conflictingAssetIds: string[];
  missingComponentIds: string[];
  missingHeaders: string[];
}

export interface CancellationExecutionRow {
  id: string;
  ticket: string;
  status: string;
  isMaterialConsumed?: boolean;
  isApprovalSent?: boolean;
  accountGroup?: string;
  resultStatus?: string;
  errorMessage?: string;
}

export interface CaseAssignmentRow {
  id: string;
  status: "Open";
  category?: string;
  openedDate?: number;
}

export interface CaseAssignmentResult {
  output: string;
  assignedCount: number;
  unassignedCaseIds: string[];
  ownerCount: number;
  casesPerOwner: number;
  remainder?: number;
  extraOwners?: CaseOwner[];
  startOwner?: CaseOwner;
  nextStartOwner?: CaseOwner;
  nextPointer?: number;
}

export interface CaseOwner {
  id: string;
  name: string;
  ownerId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoundRobinHistoryEntry {
  batchId: number;
  totalCases: number;
  baseCases: number;
  extraCases: number;
  extraOwners: CaseOwner[];
  startOwner: CaseOwner | null;
  nextStartOwner: CaseOwner | null;
  timestamp: string;
}

export interface CumulativeLoadMap {
  [ownerId: string]: { total: number; extra: number };
}

export interface QuantityOwnerConfig {
  id: string;
  name: string;
  ownerId: string;
  selected: boolean;
  quantity: string;
}

export type CaseAssignMode = "equal" | "owner-wise" | "quantity-wise";

export interface TicketStats {
  total: number;
  breakdown: Record<string, number>;
  unknown: number;
}

export interface DiscrepancyDiffItem {
  ticket: string;
  step1Count: number;
  isRequested: boolean;
  isDuplicateInStep1: boolean;
  salesforceRow?: CancellationExecutionRow;
  status: "matched" | "missing" | "unexpected";
  diagnosis: string;
}

export interface PendingTransferException {
  componentId: string;
  newCid: string;
  status: "Draft" | "AMC";
  remark: string;
}

export const CHILD_DETAILS_PARENT_TARGET_RECORD_TYPE_ID = "012Ny0000003SvrIAE";
export const SOQL_BATCH_SIZE = 400;
export const CANCELLATION_BATCH_SIZE = 400;

export interface CancellationBatchDescriptor {
  batchNumber: number;
  tickets: string[];
  query: string;
}

export type CancellationBatchPasteState = "complete" | "partial" | "pending";

export interface CancellationBatchStatusItem {
  batchNumber: number;
  query: string;
  ticketCount: number;
  uniqueTicketCount: number;
  matchedCount: number;
  missingCount: number;
  missingTickets: string[];
  exclusiveTicketCount: number;
  exclusiveMatchedCount: number;
  coveragePercent: number;
  isPasted: boolean;
  state: CancellationBatchPasteState;
  matchedOnlyBySharedTickets: boolean;
}

export interface CancellationBatchSyncStatus {
  totalBatches: number;
  pastedBatchCount: number;
  completeBatchCount: number;
  partialBatchCount: number;
  pendingBatchCount: number;
  pastedBatchNumbers: number[];
  pendingBatchNumbers: number[];
  allBatchesPasted: boolean;
  allTicketsPresent: boolean;
  totalUniqueTicketsInBatches: number;
  totalMatchedUniqueTickets: number;
  totalMissingUniqueTickets: number;
  batches: CancellationBatchStatusItem[];
}

export const CANCELLATION_BATCH_SELECT_BASE =
  "SELECT Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c, Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status";

export const CANCELLATION_BATCH_SELECT_WITH_ACCOUNT_NAME =
  "SELECT Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c, Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, Account.Name, FGR_Approved_Reject_For_CRBF__c, AssetId, Status";

export const CANCELLATION_QUERY_TEMPLATE = `SELECT Id, Ticket_Number_Read_Only__c, Status
FROM WorkOrder
WHERE Status != 'Completed' AND Ticket_Number_Read_Only__c IN (
{{tickets}}
)`;

export const defaultTemplates: Template[] = [
  {
    id: "1",
    name: "Update Accepted and None",
    category: "WorkOrder",
    soql: `SELECT Id, Status
FROM WorkOrder
WHERE Status NOT IN ('Completed','Canceled','Cancellation Requested')
AND ParentWorkOrderId = null
AND Ticket_Number_Read_Only__c IN (
{{tickets}}
)`,
    favourite: true,
  },
  {
    id: "3",
    name: "Asset Transfer",
    category: "Asset",
    soql: "",
    favourite: false,
    type: "asset-transfer",
  },
  {
    id: "19",
    name: "Cancellation Requested",
    category: "WorkOrder",
    soql: `SELECT Id, Ticket_Number_Read_Only__c, Status\nFROM WorkOrder\nWHERE ParentWorkOrderId = null and Status not in ('Completed','Canceled') AND Ticket_Number_Read_Only__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "20",
    name: "CHILD TO PARENT UPDATED",
    category: "Asset",
    soql: "SELECT Id, Component_Id__c, Parent.AccountId, ParentId, RecordTypeId FROM Asset WHERE RecordType.Name = 'Component' and Component_Id__c IN (\n{{tickets}}\n)",
    favourite: false,
  },
  {
    id: "4",
    name: "Case Assign",
    category: "Case",
    soql: "",
    favourite: false,
  },
  {
    id: "5",
    name: "TC (Technician Check)",
    category: "ServiceAppointment",
    soql: `SELECT Id,\n       Work_Order__c,\n       FSSK__FSK_Assigned_Service_Resource__c,\n       FSSK__FSK_Assigned_Service_Resource__r.Name\nFROM ServiceAppointment\nWHERE Ticket_Numbers__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "6",
    name: "TSC (Ticket Status Count)",
    category: "WorkOrder",
    soql: `SELECT Status,\n       COUNT(Id)\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n{{tickets}}\n)\nGROUP BY Status\nORDER BY COUNT(Id) DESC`,
    favourite: false,
  },
  {
    id: "7",
    name: "PO (Payout / Product Information)",
    category: "WorkOrder",
    soql: `SELECT Id,\n       ParentWorkOrderId,\n       Status,\n       Payout__c,\n       Asset.Product_Sub_Family__r.Code__c\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "9",
    name: "Account ID Fetch",
    category: "Account",
    soql: `SELECT Customer_ID__c, Id\nFROM Account\nWHERE Customer_ID__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "10",
    name: "Technician Assessment Link",
    category: "Contact",
    soql: `SELECT Name, Assessment_Link__c\nFROM Contact\nWHERE Technician_Number__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "11",
    name: "Asset by Department",
    category: "Asset",
    soql: `SELECT Id, Component_Id__c, Account.Name, RecordType.Name, Account.Id, Account.Group__c, Account.Customer_ID__c, Account.SAP_Customer_Id__c\nFROM Asset\nWHERE Service_Department_L__c = 'a3cNy0000001IStIAM' AND Account_Group__c = 'NON NAMO'`,
    favourite: false,
  },
  {
    id: "12",
    name: "Asset ID Fetch",
    category: "Asset",
    soql: `SELECT Component_Id__c, Id, Account.Customer_ID__c, Record_Type__c, Parent.Id, Parent.Account.Id\nFROM Asset\nWHERE Component_Id__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "16",
    name: "Deactivate Comment",
    category: "User",
    soql: `SELECT Deactivation_Comment__c\nFROM User\nWHERE CommunityNickname IN (\n{{tickets}}\n)`,
    favourite: false,
  },
  {
    id: "17",
    name: "Due Date Fix",
    category: "ServiceAppointment",
    soql: `SELECT Id, Status, IsBundleMember, IsManuallyBundled, RelatedBundleId, Work_Order__r.Status, DueDate, SchedEndTime, SchedStartTime\nFROM ServiceAppointment\nWHERE Ticket_Numbers__c IN (\n{{tickets}}\n) AND Work_Order__r.Status != 'Completed'`,
    favourite: false,
  },
  {
    id: "18",
    name: "Service Appointment",
    category: "ServiceAppointment",
    soql: `SELECT Id, Status\nFROM ServiceAppointment\nWHERE Ticket_Numbers__c IN (\n{{tickets}}\n)`,
    favourite: false,
  },
];

export const CATEGORY_MAP: Record<string, { label: string; color: string }> = {
  B: { label: "Breakdown", color: "bg-red-500" },
  I: { label: "Installation", color: "bg-blue-500" },
  S: { label: "Regular Service", color: "bg-green-500" },
  X: { label: "Stock Defective", color: "bg-orange-500" },
  C: { label: "Commissioning", color: "bg-purple-500" },
  A: { label: "AutoPMS", color: "bg-teal-500" },
  D: { label: "Demo", color: "bg-pink-500" },
};

export const EMAIL_TEMPLATE = `Hello,\nYour service ticket status has been updated to Accepted. Kindly check and revert.\n`;
export const POST_TEMPLATE = `@tag_user Your service ticket status has been updated to Accepted. Kindly check and revert.`;

export function createOwnerId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `owner-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getDefaultCaseOwners(): CaseOwner[] {
  const now = new Date().toISOString();
  return [
    { id: createOwnerId(), name: "Salesforce Team", ownerId: "005Ny00000QgwYTIAZ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Pankaj Singh", ownerId: "005Ny00000R1Nr3IAF", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Ranjith", ownerId: "005Ny00000Ab3R1IAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Rutuja", ownerId: "005Ny00000Ab3QzIAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Sanket", ownerId: "005Ny00000Ab3R0IAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Shalini Awasthi", ownerId: "005Ny00000Ab3R2IAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Sidhant Giri", ownerId: "005Ny00000Ab3R5IAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Sreejith", ownerId: "005Ny00000Ab3R4IAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "Sunil Badampudi", ownerId: "005Ny00000Ab3R3IAJ", isActive: true, createdAt: now, updatedAt: now },
    { id: createOwnerId(), name: "JP Mohapatra", ownerId: "005Ny00000SHAKcIAP", isActive: true, createdAt: now, updatedAt: now },
  ];
}

export function isValidOwnerRecord(value: unknown): value is CaseOwner {
  if (!value || typeof value !== "object") return false;
  const record = value as CaseOwner;
  return Boolean(
    typeof record.id === "string" &&
      typeof record.name === "string" &&
      typeof record.ownerId === "string" &&
      typeof record.isActive === "boolean" &&
      typeof record.createdAt === "string" &&
      typeof record.updatedAt === "string"
  );
}

export function buildQuantityConfig(owners: CaseOwner[]): QuantityOwnerConfig[] {
  return owners
    .filter((owner) => owner.isActive)
    .map((owner) => ({
      id: owner.id,
      name: owner.name,
      ownerId: owner.ownerId,
      selected: true,
      quantity: "",
    }));
}

export async function readApiError(response: Response) {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === "string" && body.error.trim()) return body.error;
  } catch {
    // Ignore JSON parsing errors and use a generic message below.
  }
  return "Request failed";
}

export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(await readApiError(response));
  }
  return response.json() as Promise<T>;
}

export function getTicketStats(tickets: string[]): TicketStats {
  const stats: TicketStats = { total: tickets.length, breakdown: {}, unknown: 0 };
  for (const ticket of tickets) {
    const firstChar = ticket.charAt(0).toUpperCase();
    if (CATEGORY_MAP[firstChar]) {
      stats.breakdown[firstChar] = (stats.breakdown[firstChar] || 0) + 1;
    } else {
      stats.unknown += 1;
    }
  }
  return stats;
}

export function cleanTicket(ticket?: string | null): string {
  if (!ticket || isEntityLockedError(ticket)) return "";
  return String(ticket)
    .replace(/['"\s\u00A0\u200B\uFEFF[\]]+/g, "")
    .toUpperCase();
}

export function escapeSOQLString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export function formatSOQLValues(values: string[]): string {
  return values.map((value) => "    '" + escapeSOQLString(value) + "'").join(",\n");
}

export function buildCancellationSOQLBatchDescriptors(
  ticketsToQuery: string[],
  batchSize: number,
  includeAccountName = false
): CancellationBatchDescriptor[] {
  if (ticketsToQuery.length === 0) return [];
  const selectClause = includeAccountName
    ? CANCELLATION_BATCH_SELECT_WITH_ACCOUNT_NAME
    : CANCELLATION_BATCH_SELECT_BASE;
  const descriptors: CancellationBatchDescriptor[] = [];
  const size = Math.max(10, Math.min(2000, Number(batchSize) || CANCELLATION_BATCH_SIZE));

  for (let i = 0; i < ticketsToQuery.length; i += size) {
    const slice = ticketsToQuery.slice(i, i + size);
    const formatted = slice.map((t) => `'${escapeSOQLString(t)}'`).join(",\n  ");
    descriptors.push({
      batchNumber: descriptors.length + 1,
      tickets: slice,
      query: `${selectClause}\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n  ${formatted}\n)`,
    });
  }

  return descriptors;
}

export function computeCancellationBatchSyncStatus(
  batchDescriptors: CancellationBatchDescriptor[],
  step3PresentTicketKeys: Set<string>
): CancellationBatchSyncStatus {
  if (batchDescriptors.length === 0) {
    return {
      totalBatches: 0,
      pastedBatchCount: 0,
      completeBatchCount: 0,
      partialBatchCount: 0,
      pendingBatchCount: 0,
      pastedBatchNumbers: [],
      pendingBatchNumbers: [],
      allBatchesPasted: false,
      allTicketsPresent: false,
      totalUniqueTicketsInBatches: 0,
      totalMatchedUniqueTickets: 0,
      totalMissingUniqueTickets: 0,
      batches: [],
    };
  }

  // Track in how many distinct batches each unique ticket key appears so a
  // duplicate ticket pasted from Batch 1 does not falsely mark Batch 2 pasted.
  const perBatchUnique = batchDescriptors.map((batch) =>
    Array.from(new Set(batch.tickets.map(cleanTicket).filter(Boolean)))
  );
  const ticketBatchOccurrences = new Map<string, number>();
  for (const uniqueTickets of perBatchUnique) {
    for (const key of uniqueTickets) {
      ticketBatchOccurrences.set(key, (ticketBatchOccurrences.get(key) || 0) + 1);
    }
  }

  const allUniqueTicketKeys = Array.from(ticketBatchOccurrences.keys());
  let totalMatchedUniqueTickets = 0;
  for (const key of allUniqueTicketKeys) {
    if (step3PresentTicketKeys.has(key)) {
      totalMatchedUniqueTickets += 1;
    }
  }

  const pastedBatchNumbers: number[] = [];
  const pendingBatchNumbers: number[] = [];
  let completeBatchCount = 0;
  let partialBatchCount = 0;

  const batches: CancellationBatchStatusItem[] = batchDescriptors.map((batch, idx) => {
    const uniqueTickets = perBatchUnique[idx] ?? [];
    const exclusiveTickets = uniqueTickets.filter((key) => (ticketBatchOccurrences.get(key) || 0) === 1);

    let matchedCount = 0;
    let exclusiveMatchedCount = 0;
    const missingTickets: string[] = [];

    for (const key of uniqueTickets) {
      if (step3PresentTicketKeys.has(key)) {
        matchedCount += 1;
        if ((ticketBatchOccurrences.get(key) || 0) === 1) {
          exclusiveMatchedCount += 1;
        }
      } else {
        missingTickets.push(key);
      }
    }

    const uniqueTicketCount = uniqueTickets.length;
    const missingCount = missingTickets.length;
    const exclusiveTicketCount = exclusiveTickets.length;
    const coveragePercent = uniqueTicketCount > 0 ? Math.round((matchedCount / uniqueTicketCount) * 100) : 0;
    const matchedOnlyBySharedTickets = matchedCount > 0 && exclusiveTicketCount > 0 && exclusiveMatchedCount === 0;

    const isPasted =
      uniqueTicketCount > 0 &&
      (exclusiveTicketCount > 0 ? exclusiveMatchedCount > 0 : matchedCount === uniqueTicketCount);

    let state: CancellationBatchPasteState = "pending";
    if (isPasted) {
      if (missingCount === 0) {
        state = "complete";
        completeBatchCount += 1;
      } else {
        state = "partial";
        partialBatchCount += 1;
      }
      pastedBatchNumbers.push(batch.batchNumber);
    } else {
      pendingBatchNumbers.push(batch.batchNumber);
    }

    return {
      batchNumber: batch.batchNumber,
      query: batch.query,
      ticketCount: batch.tickets.length,
      uniqueTicketCount,
      matchedCount,
      missingCount,
      missingTickets,
      exclusiveTicketCount,
      exclusiveMatchedCount,
      coveragePercent,
      isPasted,
      state,
      matchedOnlyBySharedTickets,
    };
  });

  const totalUniqueTicketsInBatches = allUniqueTicketKeys.length;
  const totalMissingUniqueTickets = Math.max(0, totalUniqueTicketsInBatches - totalMatchedUniqueTickets);
  const pastedBatchCount = pastedBatchNumbers.length;
  const pendingBatchCount = pendingBatchNumbers.length;

  return {
    totalBatches: batchDescriptors.length,
    pastedBatchCount,
    completeBatchCount,
    partialBatchCount,
    pendingBatchCount,
    pastedBatchNumbers,
    pendingBatchNumbers,
    allBatchesPasted: batchDescriptors.length > 0 && pendingBatchCount === 0,
    allTicketsPresent: batchDescriptors.length > 0 && totalMissingUniqueTickets === 0,
    totalUniqueTicketsInBatches,
    totalMatchedUniqueTickets,
    totalMissingUniqueTickets,
    batches,
  };
}

export function buildChildDetailsParentSOQL(componentIds: string[]): string {
  if (componentIds.length === 0) return "";
  return [
    "SELECT Id,",
    "Component_Id__c,",
    "Parent.AccountId,",
    "ParentId,",
    "RecordTypeId",
    "FROM Asset",
    "WHERE RecordType.Name = 'Component' and Component_Id__c IN (",
    formatSOQLValues(componentIds),
    ")",
  ].join("\n");
}

export function transformChildDetailsToParent(
  componentIds: string[],
  sourceResult: string
): ChildDetailsParentTransformResult {
  const parsed = parseSOQLResultWithHeaders(sourceResult);
  const requiredColumns = [
    { label: "Id", headers: ["id"] },
    { label: "Component_Id__c", headers: CHILD_DETAILS_COMPONENT_ID_HEADERS },
    { label: "Parent.AccountId", headers: CHILD_DETAILS_PARENT_ACCOUNT_ID_HEADERS },
  ];

  const result: ChildDetailsParentTransformResult = {
    output: "",
    sourceRows: parsed.rows.length,
    returnedComponentCount: 0,
    generatedRows: 0,
    skippedRows: 0,
    duplicateRows: 0,
    unexpectedComponentRows: 0,
    missingComponentIdRows: 0,
    missingAssetIdRows: 0,
    missingParentAccountIdRows: 0,
    invalidAssetIdRows: 0,
    invalidParentAccountIdRows: 0,
    conflictingAssetIds: [],
    missingComponentIds: [],
    missingHeaders: requiredColumns
      .filter((column) => !hasAnyHeader(parsed.headers, column.headers))
      .map((column) => column.label),
  };

  if (result.missingHeaders.length > 0) return result;

  const requestedComponents = new Map<string, string>();
  for (const componentId of componentIds) {
    const componentKey = componentId.toLowerCase();
    if (!requestedComponents.has(componentKey)) {
      requestedComponents.set(componentKey, componentId);
    }
  }

  type Candidate = {
    assetId: string;
    assetKey: string;
    parentAccountId: string;
    accountKey: string;
  };

  const returnedComponentKeys = new Set<string>();
  const candidatesByComponent = new Map<string, Candidate[]>();
  const candidateByAsset = new Map<string, Candidate>();
  const conflictingAssetKeys = new Set<string>();

  for (const sourceRow of parsed.rows) {
    const componentId = getRowValue(sourceRow, CHILD_DETAILS_COMPONENT_ID_HEADERS);
    if (!componentId) {
      result.missingComponentIdRows += 1;
      continue;
    }

    const componentKey = componentId.toLowerCase();
    if (!requestedComponents.has(componentKey)) {
      result.unexpectedComponentRows += 1;
      continue;
    }

    returnedComponentKeys.add(componentKey);

    const assetId = getRowValue(sourceRow, ["id"]);
    if (!assetId) {
      result.missingAssetIdRows += 1;
      continue;
    }
    if (!SALESFORCE_ID_REGEX.test(assetId)) {
      result.invalidAssetIdRows += 1;
      continue;
    }

    const parentAccountId = getRowValue(sourceRow, CHILD_DETAILS_PARENT_ACCOUNT_ID_HEADERS);
    if (!parentAccountId) {
      result.missingParentAccountIdRows += 1;
      continue;
    }
    if (!SALESFORCE_ID_REGEX.test(parentAccountId)) {
      result.invalidParentAccountIdRows += 1;
      continue;
    }

    const assetKey = getSalesforceRecordKey(assetId);
    const accountKey = getSalesforceRecordKey(parentAccountId);
    const existingCandidate = candidateByAsset.get(assetKey);
    if (existingCandidate) {
      if (existingCandidate.accountKey === accountKey) {
        result.duplicateRows += 1;
      } else {
        conflictingAssetKeys.add(assetKey);
      }
      continue;
    }

    const candidate: Candidate = {
      assetId,
      assetKey,
      parentAccountId,
      accountKey,
    };
    candidateByAsset.set(assetKey, candidate);
    const componentCandidates = candidatesByComponent.get(componentKey) ?? [];
    componentCandidates.push(candidate);
    candidatesByComponent.set(componentKey, componentCandidates);
  }

  const processedComponentKeys = new Set<string>();
  const outputRows = [buildCSVRow(["_", "Id", "AccountId", "ParentId", "RecordTypeId"])];

  for (const componentId of componentIds) {
    const componentKey = componentId.toLowerCase();
    if (processedComponentKeys.has(componentKey)) continue;
    processedComponentKeys.add(componentKey);

    for (const candidate of candidatesByComponent.get(componentKey) ?? []) {
      if (conflictingAssetKeys.has(candidate.assetKey)) continue;
      outputRows.push(
        buildCSVRow([
          "[Asset]",
          candidate.assetId,
          candidate.parentAccountId,
          "",
          CHILD_DETAILS_PARENT_TARGET_RECORD_TYPE_ID,
        ])
      );
      result.generatedRows += 1;
    }
  }

  for (const [componentKey, componentId] of requestedComponents) {
    if (!returnedComponentKeys.has(componentKey)) {
      result.missingComponentIds.push(componentId);
    }
  }

  for (const assetKey of conflictingAssetKeys) {
    const candidate = candidateByAsset.get(assetKey);
    if (candidate) result.conflictingAssetIds.push(candidate.assetId);
  }

  result.returnedComponentCount = returnedComponentKeys.size;
  result.skippedRows = Math.max(0, result.sourceRows - result.generatedRows);
  result.output = outputRows.join("\n");
  return result;
}

export function parseCancellationExecutionRows(
  input: string,
  expectedTickets: string[] = []
): CancellationExecutionRow[] {
  if (!input || !input.trim()) return [];
  const expectedSet = new Set(expectedTickets.map(cleanTicket));
  const lines = input.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  const results: CancellationExecutionRow[] = [];
  const seenIds = new Set<string>();

  let idIdx = -1;
  let ticketIdx = -1;
  let statusIdx = -1;
  let resultStatusIdx = -1;
  let errorIdx = -1;

  for (const line of lines) {
    const tokens = parseCSVLine(line);
    if (tokens.length === 0) continue;
    const lowerTokens = tokens.map((t) => cleanHeader(t));

    const isHeader = lowerTokens.some(
      (t) =>
        t === "id" ||
        t.endsWith(".id") ||
        t === "workorderid" ||
        t.includes("ticket") ||
        t.includes("status") ||
        t.includes("error")
    );

    if (isHeader) {
      lowerTokens.forEach((token, idx) => {
        if (token === "__status" || token === "resultstatus") resultStatusIdx = idx;
        else if (token === "id" || token.endsWith(".id") || token === "workorderid") {
          if (idIdx === -1) idIdx = idx;
        } else if (token.includes("ticket") || token.includes("casenumber") || token === "number") {
          ticketIdx = idx;
        } else if (token === "status") {
          statusIdx = idx;
        } else if (token.includes("error")) {
          errorIdx = idx;
        }
      });
      continue;
    }

    let rowId = "";
    let rowTicket = "";
    let rowStatus = "Canceled";
    let resultStatus = "";
    let errorMessage = "";

    if (idIdx !== -1 && tokens[idIdx]) {
      const candidate = cleanSalesforceId(tokens[idIdx]);
      if (SALESFORCE_ID_REGEX.test(candidate)) rowId = candidate;
    }
    if (ticketIdx !== -1 && tokens[ticketIdx]) {
      const candidate = cleanTicket(tokens[ticketIdx]);
      if (candidate !== rowId && !candidate.toUpperCase().startsWith("0WO")) rowTicket = candidate;
    }
    if (statusIdx !== -1 && tokens[statusIdx]) {
      const candidate = cleanValue(tokens[statusIdx]);
      if (candidate && candidate !== rowTicket && candidate !== rowId) rowStatus = candidate;
    }
    if (resultStatusIdx !== -1 && tokens[resultStatusIdx]) {
      resultStatus = cleanValue(tokens[resultStatusIdx]);
    }
    if (errorIdx !== -1 && tokens[errorIdx]) {
      errorMessage = cleanValue(tokens[errorIdx]);
    }

    if (!rowId) {
      for (const tok of tokens) {
        const cleaned = cleanSalesforceId(tok);
        if (SALESFORCE_ID_REGEX.test(cleaned)) {
          rowId = cleaned;
          break;
        }
      }
    }

    if (!rowTicket) {
      for (const tok of tokens) {
        const cleaned = cleanTicket(tok);
        if (cleaned && cleaned !== rowId && expectedSet.has(cleaned)) {
          rowTicket = cleaned;
          break;
        }
      }
      if (!rowTicket) {
        for (const tok of tokens) {
          const cleaned = cleanTicket(tok);
          const upper = cleaned.toUpperCase();
          if (
            cleaned &&
            cleaned !== rowId &&
            !upper.startsWith("0WO") &&
            upper !== "WORKORDER" &&
            upper !== "[WORKORDER]" &&
            upper !== "_" &&
            /^[A-Za-z0-9_-]{6,35}$/.test(cleaned)
          ) {
            rowTicket = cleaned;
            break;
          }
        }
      }
    }

    if (rowId && rowTicket) {
      const idKey = rowId.toLowerCase();
      if (!seenIds.has(idKey)) {
        seenIds.add(idKey);
        results.push({
          id: rowId,
          ticket: rowTicket,
          status: rowStatus,
          resultStatus,
          errorMessage,
        });
      }
    }
  }

  return results;
}

export function buildCancellationCanceledOutput(
  rows: CancellationExecutionRow[],
  _cancellationType?: string
): string {
  const outputRows = [buildTSVRow(["_", "Id", "Ticket_Number_Read_Only__c", "Status"])];
  for (const row of rows) {
    outputRows.push(buildTSVRow(["[WorkOrder]", row.id, row.ticket, "Canceled"]));
  }
  return outputRows.join("\n");
}

export function buildCaseAssignmentRows(input: string): CaseAssignmentRow[] {
  if (!input || !input.trim()) return [];
  const rows: CaseAssignmentRow[] = [];
  const seen = new Set<string>();

  const lines = input.split("\n");
  for (const line of lines) {
    for (const match of line.matchAll(CASE_ID_REGEX)) {
      const caseId = match[1];
      const recordKey = caseId?.slice(0, 15);
      if (!caseId || !recordKey || seen.has(recordKey)) continue;
      seen.add(recordKey);

      let openedDate: number | undefined = undefined;
      const dateMatch = line.match(/\b(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})\b/);
      if (dateMatch) {
        const day = parseInt(dateMatch[1]!, 10);
        const month = parseInt(dateMatch[2]!, 10) - 1;
        const year = parseInt(dateMatch[3]!, 10);
        openedDate = new Date(year, month, day).getTime();
      } else {
        const isoMatch = line.match(/\b(\d{4})[\/\.-](\d{1,2})[\/\.-](\d{1,2})\b/);
        if (isoMatch) {
          const year = parseInt(isoMatch[1]!, 10);
          const month = parseInt(isoMatch[2]!, 10) - 1;
          const day = parseInt(isoMatch[3]!, 10);
          openedDate = new Date(year, month, day).getTime();
        }
      }

      rows.push({ id: caseId, status: "Open", openedDate });
    }
  }

  return rows;
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  if (size <= 0) return [items];
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export function downloadTextFile(filename: string, content: string, type = "text/plain;charset=utf-8;") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function buildCaseAssignmentOutput(
  assignments: Array<{ row: CaseAssignmentRow; owner: Pick<CaseOwner, "ownerId"> }>
) {
  const outputLines: string[] = ['"_","Id","Status","OwnerId"'];
  assignments.forEach(({ row, owner }) => {
    outputLines.push(`"[Case]","${row.id}","${row.status}","${owner.ownerId}"`);
  });
  return outputLines.join("\n");
}

function getSecureRandomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const maxUint32 = 0x1_0000_0000;
    const limit = Math.floor(maxUint32 / maxExclusive) * maxExclusive;
    const buffer = new Uint32Array(1);
    let value = 0;

    do {
      crypto.getRandomValues(buffer);
      value = buffer[0] ?? 0;
    } while (value >= limit);

    return value % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

export function shuffleItems<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = getSecureRandomIndex(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex]!, shuffled[index]!];
  }
  return shuffled;
}

function sortCaseAssignmentRows(rows: CaseAssignmentRow[]): CaseAssignmentRow[] {
  const groups = new Map<string, CaseAssignmentRow[]>();
  rows.forEach((r) => {
    const cat = r.category || "none";
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat)!.push(r);
  });

  const sortedRows: CaseAssignmentRow[] = [];
  const categories = Array.from(groups.keys()).sort((a, b) => {
    if (a === "none") return 1;
    if (b === "none") return -1;
    return a.localeCompare(b);
  });

  for (const cat of categories) {
    const sortedGroup = [...groups.get(cat)!].sort((a, b) => {
      const aDate = a.openedDate ?? Infinity;
      const bDate = b.openedDate ?? Infinity;
      return aDate - bDate;
    });
    sortedRows.push(...sortedGroup);
  }

  return sortedRows;
}

export function buildBalancedAssignments(
  rows: CaseAssignmentRow[],
  owners: CaseOwner[],
  roundRobinPointer?: number
): CaseAssignmentResult {
  const isRoundRobin = roundRobinPointer !== undefined;
  const sortedRows = sortCaseAssignmentRows(rows);
  const shuffledOwners = isRoundRobin ? owners : shuffleItems(owners);

  if (owners.length === 0) {
    return {
      output: buildCaseAssignmentOutput([]),
      assignedCount: 0,
      unassignedCaseIds: rows.map((r) => r.id),
      ownerCount: 0,
      casesPerOwner: 0,
    };
  }

  const casesPerOwner = Math.floor(rows.length / owners.length);
  const remainder = isRoundRobin ? rows.length % owners.length : 0;
  const totalToAssign = casesPerOwner * owners.length + remainder;

  const assignments: Array<{ row: CaseAssignmentRow; owner: Pick<CaseOwner, "ownerId"> }> = [];
  const extraOwners: CaseOwner[] = [];
  let nextPointer = roundRobinPointer ?? 0;
  let startOwner: CaseOwner | undefined;
  let nextStartOwner: CaseOwner | undefined;

  if (isRoundRobin) {
    const startIndex = roundRobinPointer % owners.length;
    startOwner = owners[startIndex];
    for (let i = 0; i < remainder; i++) {
      extraOwners.push(owners[(startIndex + i) % owners.length]!);
    }
    nextPointer = (startIndex + remainder) % owners.length;
    nextStartOwner = owners[nextPointer];
  }

  let rPtr = isRoundRobin ? roundRobinPointer % owners.length : 0;
  for (let i = 0; i < totalToAssign; i++) {
    const owner = shuffledOwners[rPtr % shuffledOwners.length]!;
    assignments.push({ row: sortedRows[i]!, owner });
    rPtr++;
  }

  return {
    output: buildCaseAssignmentOutput(assignments),
    assignedCount: assignments.length,
    unassignedCaseIds: sortedRows.slice(totalToAssign).map((row) => row.id),
    ownerCount: owners.length,
    casesPerOwner,
    remainder,
    extraOwners,
    startOwner,
    nextStartOwner,
    nextPointer,
  };
}

export function buildQuantityWiseAssignments(
  rows: CaseAssignmentRow[],
  ownerConfigs: QuantityOwnerConfig[]
): { result?: CaseAssignmentResult; error?: string } {
  if (!rows.length) return { error: "No Case IDs found" };

  const selectedOwners = ownerConfigs
    .filter((owner) => owner.selected)
    .map((owner) => ({
      ownerId: owner.ownerId,
      quantity: Number(owner.quantity || 0),
    }));

  if (!selectedOwners.length) {
    return { error: "Select at least one owner" };
  }

  if (selectedOwners.some((owner) => !Number.isSafeInteger(owner.quantity) || owner.quantity < 0)) {
    return { error: "Each quantity must be a whole number of zero or more" };
  }

  const totalQuantity = selectedOwners.reduce((sum, owner) => sum + owner.quantity, 0);
  if (totalQuantity > rows.length) {
    return { error: `Selected quantity (${totalQuantity}) cannot exceed ${rows.length} Case IDs` };
  }

  const sortedRows = sortCaseAssignmentRows(rows);
  const assignments: Array<{ row: CaseAssignmentRow; owner: { ownerId: string } }> = [];
  let rowIndex = 0;
  const remainingNeeds = selectedOwners.map((o) => ({ ownerId: o.ownerId, qty: o.quantity }));

  while (rowIndex < totalQuantity) {
    let assignedInRound = false;
    for (const ownerNeed of remainingNeeds) {
      if (ownerNeed.qty > 0 && rowIndex < totalQuantity) {
        assignments.push({ row: sortedRows[rowIndex]!, owner: { ownerId: ownerNeed.ownerId } });
        ownerNeed.qty--;
        rowIndex++;
        assignedInRound = true;
      }
    }
    if (!assignedInRound) break;
  }

  return {
    result: {
      output: buildCaseAssignmentOutput(assignments),
      assignedCount: assignments.length,
      unassignedCaseIds: sortedRows.slice(rowIndex).map((row) => row.id),
      ownerCount: selectedOwners.length,
      casesPerOwner: 0,
    } satisfies CaseAssignmentResult,
  };
}

export function transformStatus(
  tsv: string,
  newStatus: string,
  expectedType?: "WorkOrder" | "ServiceAppointment"
): string {
  if (!tsv.trim()) return "";
  const lines = tsv.split(/\r?\n/);
  if (lines.length < 2) return tsv;

  if (expectedType) {
    const hasWrongType = lines.some((line, i) => {
      if (i === 0 || !line.trim()) return false;
      if (expectedType === "WorkOrder" && (line.includes("[ServiceAppointment]") || line.includes('"08p'))) return true;
      if (expectedType === "ServiceAppointment" && (line.includes("[WorkOrder]") || line.includes('"0WO'))) return true;
      return false;
    });
    if (hasWrongType) {
      return `ERROR: Invalid data pasted.\nYou pasted the wrong record type. Please ensure you are pasting ${expectedType} results.`;
    }
  }

  const delimiter = tsv.includes("\t") ? "\t" : tsv.includes(",") ? "," : "\t";
  const headers = (lines[0] || "").split(delimiter).map((h) => h.replace(/^"|"$/g, "").trim());
  const statusIdx = headers.findIndex((h) => h.toLowerCase() === "status");
  if (statusIdx === -1) return tsv;

  const result = [lines[0]];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;
    const cols = line.split(delimiter);
    if (cols.length > statusIdx) {
      const oldVal = cols[statusIdx];
      const hasQuotes = (oldVal || "").startsWith('"') && (oldVal || "").endsWith('"');
      cols[statusIdx] = hasQuotes ? `"${newStatus}"` : newStatus;
    }
    result.push(cols.join(delimiter));
  }

  return result.join("\n");
}

export type AssetTransferDispatchStyle = "tabular" | "numbered" | "bullets";

function escapeTransferHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTransferSummaryCounts(completedCount: number, pendingCount: number): string {
  const parts: string[] = [];
  if (completedCount > 0) parts.push(`${completedCount} Completed`);
  if (pendingCount > 0) parts.push(`${pendingCount} Pending`);
  return parts.join(", ");
}

export function buildCompletedTransferAsciiTable(pairs: readonly AssetTransferPair[]): string {
  if (pairs.length === 0) return "";
  const remark = "Successfully transferred";
  const headers = ["#", "Component ID", "Transferred To (Customer ID)", "Status", "Remarks"] as const;
  const rows = pairs.map((pair, index) => [
    String(index + 1),
    pair.componentId,
    pair.newCid,
    "Completed",
    remark,
  ]);
  const widths = headers.map((header, colIdx) =>
    Math.max(header.length, ...rows.map((row) => (row[colIdx] ?? "").length))
  );
  const pad = (str: string, width: number) => str + " ".repeat(Math.max(0, width - str.length));
  const border = `+${widths.map((w) => "-".repeat(w + 2)).join("+")}+`;
  const headerLine = `| ${headers.map((h, i) => pad(h, widths[i] ?? 0)).join(" | ")} |`;
  const bodyLines = rows.map((row) => `| ${row.map((cell, i) => pad(cell, widths[i] ?? 0)).join(" | ")} |`);
  return [border, headerLine, border, ...bodyLines, border].join("\n");
}

export function buildCompletedTransferHtmlTable(pairs: readonly AssetTransferPair[]): string {
  if (pairs.length === 0) return "";
  const rowsHtml = pairs
    .map((pair, index) => {
      const rowBg = index % 2 === 1 ? "#f8fafc" : "#ffffff";
      return `    <tr style="background-color: ${rowBg};">
      <td style="border: 1px solid #94a3b8; padding: 7px 10px; text-align: center; vertical-align: top; color: #334155;">${index + 1}</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-family: Consolas, Menlo, monospace; font-weight: 600; color: #0f172a;">${escapeTransferHtml(pair.componentId)}</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-family: Consolas, Menlo, monospace; font-weight: 600; color: #0f172a;">${escapeTransferHtml(pair.newCid)}</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-weight: bold; color: #166534; background-color: #f0fdf4;">Completed</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; color: #334155;">Successfully transferred</td>
    </tr>`;
    })
    .join("\n");

  return `<table style="border-collapse: collapse; width: 100%; border: 1px solid #94a3b8; font-family: Calibri, Arial, sans-serif; font-size: 13px; margin: 10px 0 14px;">
  <thead>
    <tr style="background-color: #f1f5f9;">
      <th style="border: 1px solid #94a3b8; padding: 8px 10px; text-align: center; font-weight: bold; color: #0f172a; width: 44px;">#</th>
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a; width: 22%;">Component ID</th>
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a; width: 24%;">Transferred To (Customer ID)</th>
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a; width: 14%;">Status</th>
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a;">Remarks</th>
    </tr>
  </thead>
  <tbody>
${rowsHtml}
  </tbody>
</table>`;
}

export function buildPendingAsciiTable(exceptions: PendingTransferException[]): string {
  if (exceptions.length === 0) return "";
  const amcIds = exceptions.filter((e) => e.status === "AMC").map((e) => e.componentId);
  const draftIds = exceptions.filter((e) => e.status === "Draft").map((e) => e.componentId);

  const maxIdLen = Math.max(12, ...exceptions.map((e) => e.componentId.length));
  const col1Width = maxIdLen + 4;
  const col2Width = 8;
  const col3Width = 84;

  const pad = (str?: string, width = 0) => {
    const s = str ?? "";
    return s + " ".repeat(Math.max(0, width - s.length));
  };

  const border = `+${"-".repeat(col1Width + 2)}+${"-".repeat(col2Width + 2)}+${"-".repeat(col3Width + 2)}+`;
  const header = `| ${pad("Component ID", col1Width)} | ${pad("Status", col2Width)} | ${pad("Remarks / Required Action", col3Width)} |`;
  const lines: string[] = [border, header, border];

  if (amcIds.length > 0) {
    const remark = "Kindly coordinate with the CBO Team to complete the asset transfer.";
    lines.push(`| ${pad(amcIds[0] ?? "", col1Width)} | ${pad("AMC", col2Width)} | ${pad(remark, col3Width)} |`);
    for (let i = 1; i < amcIds.length; i++) {
      lines.push(`| ${pad(amcIds[i] ?? "", col1Width)} | ${pad("", col2Width)} | ${pad("", col3Width)} |`);
    }
    lines.push(border);
  }

  if (draftIds.length > 0) {
    const remark =
      "Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.";
    lines.push(`| ${pad(draftIds[0] ?? "", col1Width)} | ${pad("Draft", col2Width)} | ${pad(remark, col3Width)} |`);
    for (let i = 1; i < draftIds.length; i++) {
      lines.push(`| ${pad(draftIds[i] ?? "", col1Width)} | ${pad("", col2Width)} | ${pad("", col3Width)} |`);
    }
    lines.push(border);
  }

  return lines.join("\n");
}

export function buildPendingHtmlTable(exceptions: PendingTransferException[]): string {
  if (exceptions.length === 0) return "";
  const amcIds = exceptions.filter((e) => e.status === "AMC").map((e) => escapeTransferHtml(e.componentId));
  const draftIds = exceptions.filter((e) => e.status === "Draft").map((e) => escapeTransferHtml(e.componentId));
  const rows: string[] = [];

  if (amcIds.length > 0) {
    rows.push(`    <tr style="background-color: #ffffff;">
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-family: Consolas, Menlo, monospace; font-weight: 600; color: #0f172a;">${amcIds.join("<br/>")}</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-weight: bold; color: #92400e; background-color: #fffbeb;">AMC</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; color: #334155;">Kindly coordinate with the CBO Team to complete the asset transfer.</td>
    </tr>`);
  }

  if (draftIds.length > 0) {
    rows.push(`    <tr style="background-color: #f8fafc;">
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-family: Consolas, Menlo, monospace; font-weight: 600; color: #0f172a;">${draftIds.join("<br/>")}</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; font-weight: bold; color: #991b1b; background-color: #fef2f2;">Draft</td>
      <td style="border: 1px solid #94a3b8; padding: 7px 12px; vertical-align: top; color: #334155;">Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.</td>
    </tr>`);
  }

  return `<table style="border-collapse: collapse; width: 100%; border: 1px solid #94a3b8; font-family: Calibri, Arial, sans-serif; font-size: 13px; margin: 10px 0 14px;">
  <thead>
    <tr style="background-color: #f1f5f9;">
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a; width: 25%;">Component ID</th>
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a; width: 14%;">Status</th>
      <th style="border: 1px solid #94a3b8; padding: 8px 12px; text-align: left; font-weight: bold; color: #0f172a;">Remarks / Required Action</th>
    </tr>
  </thead>
  <tbody>
${rows.join("\n")}
  </tbody>
</table>`;
}

export function buildAssetTransferEmailText(
  completedPairs: readonly AssetTransferPair[],
  pendingExceptions: PendingTransferException[],
  style: AssetTransferDispatchStyle
): string {
  if (completedPairs.length === 0 && pendingExceptions.length === 0) return "";
  const hasCompleted = completedPairs.length > 0;
  const hasPending = pendingExceptions.length > 0;
  const summary = formatTransferSummaryCounts(completedPairs.length, pendingExceptions.length);
  const lines: string[] = [
    "Hi Team,",
    "",
    `Please find below the asset transfer status summary (${summary}):`,
    "",
  ];

  if (style === "tabular") {
    let sectionNumber = 1;
    if (hasCompleted) {
      lines.push(
        `${sectionNumber}. Asset Transfer Completed (Total: ${completedPairs.length})`,
        "",
        buildCompletedTransferAsciiTable(completedPairs),
        ""
      );
      sectionNumber += 1;
    }
    if (hasPending) {
      lines.push(
        `${sectionNumber}. Pending Asset Transfer Exceptions (Total: ${pendingExceptions.length})`,
        "",
        buildPendingAsciiTable(pendingExceptions),
        ""
      );
    }
    lines.push(
      hasPending
        ? "Please take the necessary action for the pending cases accordingly."
        : "Please consider the above updates and take the necessary action accordingly."
    );
    return lines.join("\n");
  }

  const draftItems = pendingExceptions.filter((e) => e.status === "Draft");
  const amcItems = pendingExceptions.filter((e) => e.status === "AMC");

  if (style === "numbered") {
    let sectionNumber = 1;
    if (hasCompleted) {
      lines.push(`${sectionNumber}. Asset Transfer Completed (Total: ${completedPairs.length})`, "");
      completedPairs.forEach((pair, idx) => {
        lines.push(
          `${idx + 1}. Component ID ${pair.componentId} has been successfully transferred to Customer ID ${pair.newCid}.`
        );
      });
      lines.push("");
      sectionNumber += 1;
    }
    if (draftItems.length > 0) {
      lines.push(`${sectionNumber}. Draft – Asset Registration Pending (Total: ${draftItems.length})`, "");
      draftItems.forEach((item, idx) => {
        lines.push(
          `${idx + 1}. Component ID ${item.componentId} – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.`
        );
      });
      lines.push("");
      sectionNumber += 1;
    }
    if (amcItems.length > 0) {
      lines.push(`${sectionNumber}. AMC – Asset Transfer Pending (Total: ${amcItems.length})`, "");
      amcItems.forEach((item, idx) => {
        lines.push(
          `${idx + 1}. Component ID ${item.componentId} – Kindly coordinate with the CBO Team to complete the asset transfer.`
        );
      });
      lines.push("");
    }
    lines.push("Please consider the above updates and take the necessary action accordingly.");
    return lines.join("\n");
  }

  if (hasCompleted) {
    lines.push(`• Asset Transfer Completed (Total: ${completedPairs.length}):`);
    completedPairs.forEach((pair) => {
      lines.push(
        `  - Component ID ${pair.componentId} has been successfully transferred to Customer ID ${pair.newCid}.`
      );
    });
    lines.push("");
  }
  if (draftItems.length > 0) {
    lines.push(`• Draft – Asset Registration Pending (Total: ${draftItems.length}):`);
    draftItems.forEach((item) => {
      lines.push(
        `  - Component ID ${item.componentId} – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.`
      );
    });
    lines.push("");
  }
  if (amcItems.length > 0) {
    lines.push(`• AMC – Asset Transfer Pending (Total: ${amcItems.length}):`);
    amcItems.forEach((item) => {
      lines.push(
        `  - Component ID ${item.componentId} – Kindly coordinate with the CBO Team to complete the asset transfer.`
      );
    });
    lines.push("");
  }
  lines.push("Please consider the above updates and take the necessary action accordingly.");
  return lines.join("\n");
}

export function buildAssetTransferEmailHtml(
  completedPairs: readonly AssetTransferPair[],
  pendingExceptions: PendingTransferException[],
  style: AssetTransferDispatchStyle
): string {
  if (completedPairs.length === 0 && pendingExceptions.length === 0) return "";
  const hasCompleted = completedPairs.length > 0;
  const hasPending = pendingExceptions.length > 0;
  const summary = formatTransferSummaryCounts(completedPairs.length, pendingExceptions.length);
  const parts: string[] = [
    "<p>Hi Team,</p>",
    `<p>Please find below the asset transfer status summary (<b>${escapeTransferHtml(summary)}</b>):</p>`,
  ];

  if (style === "tabular") {
    let sectionNumber = 1;
    if (hasCompleted) {
      parts.push(
        `<p><b>${sectionNumber}. Asset Transfer Completed (Total: ${completedPairs.length})</b></p>${buildCompletedTransferHtmlTable(completedPairs)}`
      );
      sectionNumber += 1;
    }
    if (hasPending) {
      parts.push(
        `<p><b>${sectionNumber}. Pending Asset Transfer Exceptions (Total: ${pendingExceptions.length})</b></p>${buildPendingHtmlTable(pendingExceptions)}`
      );
    }
    parts.push(
      hasPending
        ? "<p>Please take the necessary action for the pending cases accordingly.</p>"
        : "<p>Please consider the above updates and take the necessary action accordingly.</p>"
    );
    return parts.join("");
  }

  const draftItems = pendingExceptions.filter((e) => e.status === "Draft");
  const amcItems = pendingExceptions.filter((e) => e.status === "AMC");

  if (style === "numbered") {
    let sectionNumber = 1;
    if (hasCompleted) {
      parts.push(
        `<p><b>${sectionNumber}. Asset Transfer Completed (Total: ${completedPairs.length})</b></p><ol style="margin: 8px 0; padding-left: 20px;">${completedPairs
          .map(
            (p) =>
              `<li>Component ID <b>${escapeTransferHtml(p.componentId)}</b> has been successfully transferred to Customer ID <b>${escapeTransferHtml(p.newCid)}</b>.</li>`
          )
          .join("")}</ol>`
      );
      sectionNumber += 1;
    }
    if (draftItems.length > 0) {
      parts.push(
        `<p><b>${sectionNumber}. Draft – Asset Registration Pending (Total: ${draftItems.length})</b></p><ol style="margin: 8px 0; padding-left: 20px;">${draftItems
          .map(
            (i) =>
              `<li>Component ID <b>${escapeTransferHtml(i.componentId)}</b> – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.</li>`
          )
          .join("")}</ol>`
      );
      sectionNumber += 1;
    }
    if (amcItems.length > 0) {
      parts.push(
        `<p><b>${sectionNumber}. AMC – Asset Transfer Pending (Total: ${amcItems.length})</b></p><ol style="margin: 8px 0; padding-left: 20px;">${amcItems
          .map(
            (i) =>
              `<li>Component ID <b>${escapeTransferHtml(i.componentId)}</b> – Kindly coordinate with the CBO Team to complete the asset transfer.</li>`
          )
          .join("")}</ol>`
      );
    }
    parts.push("<p>Please consider the above updates and take the necessary action accordingly.</p>");
    return parts.join("");
  }

  if (hasCompleted) {
    parts.push(
      `<p><b>• Asset Transfer Completed (Total: ${completedPairs.length})</b></p><ul style="margin: 8px 0; padding-left: 20px;">${completedPairs
        .map(
          (p) =>
            `<li>Component ID <b>${escapeTransferHtml(p.componentId)}</b> has been successfully transferred to Customer ID <b>${escapeTransferHtml(p.newCid)}</b>.</li>`
        )
        .join("")}</ul>`
    );
  }
  if (draftItems.length > 0) {
    parts.push(
      `<p><b>• Draft – Asset Registration Pending (Total: ${draftItems.length})</b></p><ul style="margin: 8px 0; padding-left: 20px;">${draftItems
        .map(
          (i) =>
            `<li>Component ID <b>${escapeTransferHtml(i.componentId)}</b> – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.</li>`
        )
        .join("")}</ul>`
    );
  }
  if (amcItems.length > 0) {
    parts.push(
      `<p><b>• AMC – Asset Transfer Pending (Total: ${amcItems.length})</b></p><ul style="margin: 8px 0; padding-left: 20px;">${amcItems
        .map(
          (i) =>
            `<li>Component ID <b>${escapeTransferHtml(i.componentId)}</b> – Kindly coordinate with the CBO Team to complete the asset transfer.</li>`
        )
        .join("")}</ul>`
    );
  }
  parts.push("<p>Please consider the above updates and take the necessary action accordingly.</p>");
  return parts.join("");
}

export function buildAssetTransferPostText(
  completedPairs: readonly AssetTransferPair[],
  pendingExceptions: PendingTransferException[],
  style: AssetTransferDispatchStyle
): string {
  if (completedPairs.length === 0 && pendingExceptions.length === 0) return "";
  const hasCompleted = completedPairs.length > 0;
  const hasPending = pendingExceptions.length > 0;
  const summary = formatTransferSummaryCounts(completedPairs.length, pendingExceptions.length);
  const lines: string[] = [
    "Hi Team,",
    "",
    `Asset Transfer Status Update (${summary}):`,
    "",
  ];

  if (style === "tabular") {
    if (hasCompleted) {
      lines.push(
        `Asset Transfer Completed (Total: ${completedPairs.length}):`,
        buildCompletedTransferAsciiTable(completedPairs),
        ""
      );
    }
    if (hasPending) {
      lines.push(
        `Pending Asset Cases (Total: ${pendingExceptions.length}):`,
        buildPendingAsciiTable(pendingExceptions),
        ""
      );
    }
    lines.push(
      hasPending
        ? "Please take the necessary action for the pending cases accordingly."
        : "Please consider the asset transfer activity completed."
    );
    return lines.join("\n");
  }

  if (hasCompleted) {
    lines.push(`Asset Transfer Completed (Total: ${completedPairs.length}):`);
    completedPairs.forEach((pair, idx) => {
      const prefix = style === "numbered" ? `${idx + 1}.` : "-";
      lines.push(`${prefix} Component ID ${pair.componentId} -> Customer ID ${pair.newCid} (Completed)`);
    });
    lines.push("");
  }

  if (hasPending) {
    lines.push(`Pending Asset Cases (Total: ${pendingExceptions.length}):`);
    pendingExceptions.forEach((item, idx) => {
      const prefix = style === "numbered" ? `${idx + 1}.` : "-";
      lines.push(`${prefix} Component ID ${item.componentId} | ${item.status} — ${item.remark}`);
    });
    lines.push("");
    lines.push("Please take the necessary action for the pending cases accordingly.");
  } else {
    lines.push("Please consider the asset transfer activity completed.");
  }

  return lines.join("\n");
}

export function buildAssetTransferPostHtml(
  completedPairs: readonly AssetTransferPair[],
  pendingExceptions: PendingTransferException[],
  style: AssetTransferDispatchStyle
): string {
  if (style !== "tabular" || (completedPairs.length === 0 && pendingExceptions.length === 0)) {
    return "";
  }
  const hasCompleted = completedPairs.length > 0;
  const hasPending = pendingExceptions.length > 0;
  const summary = formatTransferSummaryCounts(completedPairs.length, pendingExceptions.length);
  const parts: string[] = [
    "<p>Hi Team,</p>",
    `<p><b>Asset Transfer Status Update (${escapeTransferHtml(summary)}):</b></p>`,
  ];
  if (hasCompleted) {
    parts.push(
      `<p><b>Asset Transfer Completed (Total: ${completedPairs.length}):</b></p>${buildCompletedTransferHtmlTable(completedPairs)}`
    );
  }
  if (hasPending) {
    parts.push(
      `<p><b>Pending Asset Cases (Total: ${pendingExceptions.length}):</b></p>${buildPendingHtmlTable(pendingExceptions)}`
    );
  }
  parts.push(
    hasPending
      ? "<p>Please take the necessary action for the pending cases accordingly.</p>"
      : "<p>Please consider the asset transfer activity completed.</p>"
  );
  return parts.join("");
}

export interface CancellationBatchPasteEntry {
  batchNumber: number;
  addedCount: number;
  duplicateCount: number;
  headerRemoved: boolean;
  timestamp: string;
}

export interface CancellationBatchMergeResult {
  mergedText: string;
  headerLine: string | null;
  headerRepeatedAndRemoved: boolean;
  addedRecordCount: number;
  duplicateRecordCount: number;
  totalRecordCount: number;
}

function splitBatchRowCells(line: string): string[] {
  if (line.includes("\t")) {
    return line.split("\t");
  }
  if (line.includes("|")) {
    return line
      .split("|")
      .map((c) => c.trim())
      .filter((tok, idx, arr) => !((idx === 0 || idx === arr.length - 1) && !tok));
  }
  if (line.includes('","') || (line.startsWith('"') && line.includes(","))) {
    return parseCSVLine(line);
  }
  return line.split(",");
}

function computeHeaderSignature(line: string): string {
  const cells = splitBatchRowCells(line).map((c) => cleanHeader(c));
  while (cells.length > 0 && !cells[cells.length - 1]) {
    cells.pop();
  }
  return cells.join("|");
}

const LIVE_SALESFORCE_ID_REGEX = /^(?=.*\d)[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/;

export function isCancellationBatchHeaderLine(
  line: string,
  expectedHeaderSignature?: string | null
): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;

  const rawCells = splitBatchRowCells(trimmed).map((c) => c.trim());
  const firstRaw = rawCells[0] ?? "";
  if (firstRaw.startsWith("[") && firstRaw.endsWith("]")) {
    return false;
  }

  const hasLiveRecordValues = rawCells.some((cell) => {
    const cleanedId = cleanSalesforceId(cell);
    const compact = cell.replace(/['"\s]+/g, "");
    return (
      LIVE_SALESFORCE_ID_REGEX.test(cleanedId) ||
      /^[BISXCAD]\d{6,}$/i.test(compact) ||
      /^blk\d{5,}$/i.test(compact)
    );
  });
  if (hasLiveRecordValues) return false;

  const sig = computeHeaderSignature(trimmed);
  if (expectedHeaderSignature && sig && sig === expectedHeaderSignature) {
    return true;
  }

  const normalizedCells = rawCells.map((c) => cleanHeader(c)).filter(Boolean);
  if (normalizedCells.length < 2) return false;

  const knownHeaderKeys = new Set([
    "id",
    "ticket_number_read_only__c",
    "parentworkorderid",
    "parentworkorder",
    "is_approval_sent__c",
    "is_mr_created__c",
    "account",
    "account.group__c",
    "fgr_approved_reject_for_crbf__c",
    "assetid",
    "status",
    "workorder.status",
    "ticket",
    "casenumber",
    "recordtype",
  ]);

  let matches = 0;
  for (const token of normalizedCells) {
    if (knownHeaderKeys.has(token) || token.includes("ticket") || token.includes("workorder") || token.includes("fgr")) {
      matches += 1;
    }
  }

  return matches >= 2 || (normalizedCells[0] === "_" && matches >= 1);
}

function getCancellationRecordKey(line: string, idColIndex: number): string {
  const cells = splitBatchRowCells(line);
  if (idColIndex >= 0 && idColIndex < cells.length) {
    const cleanedId = cleanSalesforceId(cells[idColIndex]);
    if (LIVE_SALESFORCE_ID_REGEX.test(cleanedId)) {
      return `id:${getSalesforceRecordKey(cleanedId)}`;
    }
  }

  for (const cell of cells) {
    const cleanedId = cleanSalesforceId(cell);
    if (LIVE_SALESFORCE_ID_REGEX.test(cleanedId)) {
      return `id:${getSalesforceRecordKey(cleanedId)}`;
    }
  }

  return `row:${cells.map((c) => c.trim().toLowerCase()).join("|")}`;
}

function detectIdColumnIndex(headerLine: string | null): number {
  if (!headerLine) return -1;
  const cols = splitBatchRowCells(headerLine).map((c) => cleanHeader(c));
  const exactIdx = cols.findIndex((c) => c === "id" || c === "workorderid");
  return exactIdx;
}

export function inspectCancellationStoredData(storedText: string): {
  headerLine: string | null;
  headers: string[];
  recordCount: number;
} {
  const lines = storedText
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { headerLine: null, headers: [], recordCount: 0 };
  }

  const first = lines[0]!;
  if (isCancellationBatchHeaderLine(first)) {
    const headers = splitBatchRowCells(first).map((c) => c.trim());
    while (headers.length > 0 && !headers[headers.length - 1]) headers.pop();
    return {
      headerLine: first,
      headers,
      recordCount: Math.max(0, lines.length - 1),
    };
  }

  return {
    headerLine: null,
    headers: [],
    recordCount: lines.length,
  };
}

function extractTrimmedRawHeaders(line: string): string[] {
  const cells = splitBatchRowCells(line).map((c) => c.trim());
  while (cells.length > 0 && !cells[cells.length - 1]) {
    cells.pop();
  }
  return cells;
}

function alignBatchRowToTargetHeaders(
  line: string,
  sourceHeaders: string[],
  targetHeaders: string[]
): string {
  const cells = splitBatchRowCells(line);
  const aligned = new Array<string>(targetHeaders.length).fill("");
  const targetIndexByName = new Map<string, number>();
  targetHeaders.forEach((h, idx) => {
    if (h && !targetIndexByName.has(h)) {
      targetIndexByName.set(h, idx);
    }
  });
  sourceHeaders.forEach((h, idx) => {
    if (!h) return;
    const targetIdx = targetIndexByName.get(h);
    if (targetIdx !== undefined && idx < cells.length) {
      aligned[targetIdx] = cells[idx] ?? "";
    }
  });
  return aligned.join("\t");
}

export function mergeCancellationBatchPaste(
  existingStoredData: string,
  incomingBatchText: string
): CancellationBatchMergeResult {
  const existingLines = existingStoredData
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim().length > 0);

  const incomingLines = incomingBatchText
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim().length > 0);

  let headerLine: string | null = null;
  let headerSignature: string | null = null;
  let targetHeaderLabels: string[] = [];
  let targetHeaders: string[] = [];
  const existingRecordLines: string[] = [];

  for (let i = 0; i < existingLines.length; i++) {
    const line = existingLines[i]!;
    if (i === 0 && isCancellationBatchHeaderLine(line)) {
      headerLine = line.replace(/\t+$/, "");
      headerSignature = computeHeaderSignature(headerLine);
      targetHeaderLabels = extractTrimmedRawHeaders(headerLine);
      targetHeaders = targetHeaderLabels.map((c) => cleanHeader(c));
      continue;
    }
    if (headerLine && isCancellationBatchHeaderLine(line, headerSignature)) {
      continue;
    }
    existingRecordLines.push(line);
  }

  let idColIndex = detectIdColumnIndex(headerLine);
  const seenKeys = new Set<string>();
  const finalRecords: string[] = [];

  for (const line of existingRecordLines) {
    const key = getCancellationRecordKey(line, idColIndex);
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      finalRecords.push(line);
    }
  }

  let headerRepeatedAndRemoved = false;
  let addedRecordCount = 0;
  let duplicateRecordCount = 0;
  let activeIncomingHeaders: string[] | null = null;

  for (let i = 0; i < incomingLines.length; i++) {
    const line = incomingLines[i]!;
    if (isCancellationBatchHeaderLine(line, headerSignature)) {
      if (!headerLine) {
        headerLine = line.replace(/\t+$/, "");
        headerSignature = computeHeaderSignature(headerLine);
        targetHeaderLabels = extractTrimmedRawHeaders(headerLine);
        targetHeaders = targetHeaderLabels.map((c) => cleanHeader(c));
        idColIndex = detectIdColumnIndex(headerLine);
        activeIncomingHeaders = null;
      } else {
        headerRepeatedAndRemoved = true;
        const incomingRawLabels = extractTrimmedRawHeaders(line);
        const incomingNormHeaders = incomingRawLabels.map((c) => cleanHeader(c));
        const incomingSig = incomingNormHeaders.join("|");

        if (incomingSig && incomingSig !== headerSignature) {
          // Append any columns introduced by this batch (e.g. ParentWorkOrder.Ticket_Number_Read_Only__c)
          // at the end so existing rows keep their indices and no new column data is ever dropped.
          let appendedNewColumn = false;
          incomingNormHeaders.forEach((norm, idx) => {
            if (!norm || targetHeaders.includes(norm)) return;
            targetHeaders.push(norm);
            targetHeaderLabels.push(incomingRawLabels[idx] || norm);
            appendedNewColumn = true;
          });
          if (appendedNewColumn) {
            headerLine = targetHeaderLabels.join("\t");
            headerSignature = targetHeaders.join("|");
            idColIndex = detectIdColumnIndex(headerLine);
          }
          activeIncomingHeaders = incomingNormHeaders;
        } else {
          activeIncomingHeaders = null;
        }
      }
      continue;
    }

    const normalizedLine =
      activeIncomingHeaders && targetHeaders.length > 0
        ? alignBatchRowToTargetHeaders(line, activeIncomingHeaders, targetHeaders)
        : line;

    const key = getCancellationRecordKey(normalizedLine, idColIndex);
    if (seenKeys.has(key)) {
      duplicateRecordCount += 1;
      continue;
    }

    seenKeys.add(key);
    finalRecords.push(normalizedLine);
    addedRecordCount += 1;
  }

  const allLines = headerLine ? [headerLine, ...finalRecords] : finalRecords;

  return {
    mergedText: allLines.join("\n"),
    headerLine,
    headerRepeatedAndRemoved,
    addedRecordCount,
    duplicateRecordCount,
    totalRecordCount: finalRecords.length,
  };
}

export interface AssetTransferProcessResult {
  hasAssetData: boolean;
  hasAccountData: boolean;
  output: string;
  rowCount: number;
  debugLines: string[];
  missingAssets: string[];
  missingCids: string[];
  successfulPairs: AssetTransferPair[];
  pendingExceptions: PendingTransferException[];
}

function getAssetTransferSkipReason(assetRow: Record<string, string>): "Draft" | "AMC" | null {
  const status = (assetRow.status || "").trim();
  const obligation = (assetRow.asset_obligation__c || assetRow.obligation || assetRow.asset_obligation || "").trim();
  if (status.toLowerCase() === "draft") {
    return "Draft";
  }
  if (
    obligation.toUpperCase() === "AMC" ||
    obligation.toLowerCase().includes("amc") ||
    status.toUpperCase() === "AMC"
  ) {
    return "AMC";
  }
  return null;
}

function getAssetTransferPendingRemark(reason: "Draft" | "AMC"): string {
  return reason === "Draft"
    ? "Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer."
    : "Kindly coordinate with the CBO Team to complete the asset transfer.";
}

export function processAssetTransfer(
  assetPairs: readonly AssetTransferPair[],
  assetSOQLResult: string,
  accountSOQLResult: string
): AssetTransferProcessResult {
  const assetData = parseAssetResult(assetSOQLResult);
  const accountData = parseAccountResult(accountSOQLResult);
  const hasAssetData = Object.keys(assetData).length > 0;
  const hasAccountData = Object.keys(accountData).length > 0;

  if (!hasAssetData || !hasAccountData) {
    return {
      hasAssetData,
      hasAccountData,
      output: "",
      rowCount: 0,
      debugLines: [],
      missingAssets: [],
      missingCids: [],
      successfulPairs: [],
      pendingExceptions: [],
    };
  }

  const assetByLower = new Map<string, Record<string, string>>();
  const assetRowsById = new Map<string, Record<string, string>>();
  for (const [componentId, row] of Object.entries(assetData)) {
    const normalizedComponentId = componentId.trim().toLowerCase();
    if (normalizedComponentId && !assetByLower.has(normalizedComponentId)) {
      assetByLower.set(normalizedComponentId, row);
    }
    const rowId = (row.id || "").trim().toLowerCase();
    if (rowId && !assetRowsById.has(rowId)) {
      assetRowsById.set(rowId, row);
    }
  }

  const accountByLower = new Map<string, string>();
  for (const [cid, id] of Object.entries(accountData)) {
    const normalizedCid = cid.trim().toLowerCase();
    if (normalizedCid && !accountByLower.has(normalizedCid)) {
      accountByLower.set(normalizedCid, id);
    }
  }

  const rows: string[] = ['"_","Id","AccountId"'];
  const debugLines: string[] = [];
  const missingAssets: string[] = [];
  const missingCids: string[] = [];
  const successfulPairs: AssetTransferPair[] = [];
  const pendingExceptions: PendingTransferException[] = [];

  for (const pair of assetPairs) {
    const assetRow =
      assetData[pair.componentId] ?? assetByLower.get(pair.componentId.trim().toLowerCase());
    if (!assetRow) {
      missingAssets.push(pair.componentId);
      debugLines.push(`❌ ${pair.componentId} → Asset not found in Component SOQL result`);
      continue;
    }

    const skipReason = getAssetTransferSkipReason(assetRow);
    if (skipReason) {
      pendingExceptions.push({
        componentId: pair.componentId,
        newCid: pair.newCid,
        status: skipReason,
        remark: getAssetTransferPendingRemark(skipReason),
      });
      const idLabel = (assetRow.id || "").trim();
      const reasonDetail =
        skipReason === "Draft"
          ? "Draft: Asset registration pending with SSG Team"
          : "AMC: Asset transfer pending with CBO Team";
      debugLines.push(`⚠️ ${pair.componentId}${idLabel ? ` (${idLabel})` : ""} → Skipped (${reasonDetail})`);
      continue;
    }

    const accountId =
      accountData[pair.newCid] ?? accountByLower.get(pair.newCid.trim().toLowerCase());
    if (!accountId) {
      missingCids.push(pair.newCid);
      debugLines.push(`❌ ${pair.componentId} → CID ${pair.newCid} not found in Account SOQL result`);
      continue;
    }

    const recordType = assetRow.record_type__c || assetRow.recordtype || "";
    if (recordType.toLowerCase().includes("component")) {
      const childAssetId = (assetRow.id || "").trim();
      const parentAssetId = (assetRow["parent.id"] || assetRow.parentid || assetRow.parent_id || "").trim();
      const parentRow = parentAssetId ? assetRowsById.get(parentAssetId.toLowerCase()) : undefined;
      const parentSkipReason = parentRow ? getAssetTransferSkipReason(parentRow) : null;
      let added = false;
      const addedIds: string[] = [];

      if (parentAssetId && !parentSkipReason) {
        rows.push(`"[Asset]","${parentAssetId}","${accountId}"`);
        addedIds.push(`${parentAssetId} (Parent.Id)`);
        added = true;
      }
      if (childAssetId && childAssetId !== parentAssetId) {
        rows.push(`"[Asset]","${childAssetId}","${accountId}"`);
        addedIds.push(`${childAssetId} (Child.Id)`);
        added = true;
      }
      if (!added) {
        if (parentSkipReason) {
          pendingExceptions.push({
            componentId: pair.componentId,
            newCid: pair.newCid,
            status: parentSkipReason,
            remark: getAssetTransferPendingRemark(parentSkipReason),
          });
          debugLines.push(`⚠️ ${pair.componentId} → Skipped (Parent.Id ${parentAssetId} is ${parentSkipReason})`);
        } else {
          debugLines.push(`❌ ${pair.componentId} → No valid asset ID found`);
        }
        continue;
      }
      successfulPairs.push(pair);
      const parentNote = parentSkipReason ? ` (Parent.Id ${parentAssetId} skipped: ${parentSkipReason})` : "";
      debugLines.push(`✅ ${pair.componentId} → ${addedIds.join(" & ")} | CID ${pair.newCid} → ${accountId}${parentNote}`);
    } else {
      const assetId = (assetRow.id || "").trim();
      if (!assetId) {
        debugLines.push(`❌ ${pair.componentId} → No valid asset ID found`);
        continue;
      }
      rows.push(`"[Asset]","${assetId}","${accountId}"`);
      successfulPairs.push(pair);
      debugLines.push(`✅ ${pair.componentId} → ${assetId} (Asset.Id) | CID ${pair.newCid} → ${accountId}`);
    }
  }

  return {
    hasAssetData,
    hasAccountData,
    output: rows.length > 1 ? rows.join("\n") : "",
    rowCount: rows.length - 1,
    debugLines,
    missingAssets,
    missingCids,
    successfulPairs,
    pendingExceptions,
  };
}
