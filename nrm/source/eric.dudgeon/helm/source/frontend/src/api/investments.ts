import { apiFetch } from './client';

export interface InvestmentSummary {
  id: number;
  arNumber: string;
  investmentCode: string | null;
  title: string;
  category: string;
  status: string;
  priority: string;
  requestedAmount: number;
  approvedAmount: number | null;
  spentAmount: number;
  forecastAmount: number | null;
  fiscalYear: number;
  segment: { name: string; code: string } | null;
  requestor: { firstName: string; lastName: string } | null;
  createdAt: string;
}

export interface InvestmentListResponse {
  data: InvestmentSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface InvestmentFilters {
  page?: number;
  pageSize?: number;
  status?: string;
  category?: string;
  segmentId?: number;
  fiscalYear?: number;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export async function getInvestments(filters: InvestmentFilters = {}): Promise<InvestmentListResponse> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });
  return apiFetch(`/investments?${params}`);
}

export async function getInvestmentStats(fiscalYear?: number) {
  const params = fiscalYear ? `?fiscalYear=${fiscalYear}` : '';
  return apiFetch(`/investments/stats${params}`);
}

export interface InvestmentDetail {
  id: number;
  arNumber: string;
  investmentCode: string | null;
  title: string;
  description: string | null;
  category: string;
  status: string;
  priority: string;
  fiscalYear: number;
  requestedAmount: number;
  budgetedAmount: number | null;
  approvedAmount: number | null;
  spentAmount: number;
  forecastAmount: number | null;
  estimatedRoi: number | null;
  npv: number | null;
  irr: number | null;
  paybackPeriodMonths: number | null;
  requestedStartDate: string | null;
  requestedEndDate: string | null;
  actualStartDate: string | null;
  actualEndDate: string | null;
  inServiceDate: string | null;
  closedAt: string | null;
  plannedDurationMonths: number | null;
  actualDurationMonths: number | null;
  avgDaysToApprove: number | null;
  daysToFirstApproval: number | null;
  currentStep: number;
  maxRequiredStep: number;
  submittedAt: string | null;
  approvedAt: string | null;
  isFlagged: boolean;
  forceApproved: boolean;
  vendor: string | null;
  departmentalReview: string | null;
  corporateReview: string | null;
  dailysDepartment: string | null;
  tccbDepartment: string | null;
  foodsEnergyLocation: string | null;
  createdAt: string;
  updatedAt: string | null;
  segment: { id: number; name: string; code: string } | null;
  department: { id: number; name: string } | null;
  requestor: { id: number; firstName: string; lastName: string; email: string } | null;
  sponsor: { id: number; firstName: string; lastName: string } | null;
  createdBy: { id: number; firstName: string; lastName: string } | null;
  lastModifiedBy: { id: number; firstName: string; lastName: string } | null;
  approvalRoute: {
    id: number;
    name: string;
    steps: Array<{ stepOrder: number; stepName: string; approvalMode: string }>;
  } | null;
  approvalActions: Array<{
    id: number;
    stepOrder: number;
    action: string;
    comment: string | null;
    createdAt: string;
    actor: { firstName: string; lastName: string };
  }>;
  comments: Array<{
    id: number;
    body: string;
    isSystem: boolean;
    createdAt: string;
    user: { firstName: string; lastName: string };
  }>;
  costLines: Array<{
    id: number;
    description: string | null;
    budgetedAmount: number;
    approvedAmount: number | null;
    actualAmount: number;
    forecastAmount: number | null;
    vendor: string | null;
    costCategory: { name: string } | null;
  }>;
  attachments: Array<{
    id: number;
    originalFilename: string;
    fileSize: number;
    contentType: string | null;
    createdAt: string;
    attachmentType: { name: string } | null;
    uploadedBy: { firstName: string; lastName: string };
  }>;
  checklistItems: Array<{
    id: number;
    label: string;
    isChecked: boolean;
    checkedAt: string | null;
    checkedBy: { firstName: string; lastName: string } | null;
  }>;
  customFieldValues: Array<{
    id: number;
    fieldId: number;
    value: string | null;
    field: {
      id: number;
      fieldName: string;
      fieldType: string;
      sectionId: number;
      isRequired: boolean;
      description: string | null;
    };
  }>;
}

export async function getInvestment(id: number): Promise<InvestmentDetail> {
  return apiFetch(`/investments/${id}`);
}

export interface InvestmentFormData {
  title: string;
  description?: string;
  segmentId: number;
  departmentId?: number;
  category: string;
  requestedAmount: number;
  fiscalYear: number;
  priority?: string;
  sponsorId?: number;
  budgetedAmount?: number;
  estimatedRoi?: number;
  npv?: number;
  irr?: number;
  paybackPeriodMonths?: number;
  requestedStartDate?: string;
  requestedEndDate?: string;
  plannedDurationMonths?: number;
  budgetId?: number;
  accountId?: number;
  investmentSizeId?: number;
  rationaleId?: number;
  approvalRouteId?: number;
  departmentalReview?: string;
  corporateReview?: string;
  dailysDepartment?: string;
  tccbDepartment?: string;
  foodsEnergyLocation?: string;
  vendor?: string;
  budgetStatus?: string;
  paymentStatus?: string;
}

export async function createInvestment(data: InvestmentFormData): Promise<InvestmentDetail> {
  return apiFetch('/investments', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateInvestment(id: number, data: Partial<InvestmentFormData>): Promise<InvestmentDetail> {
  return apiFetch(`/investments/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export interface SegmentOption {
  id: number;
  name: string;
  code: string;
  discountRate: number | null;
}

export async function getSegments(): Promise<SegmentOption[]> {
  return apiFetch('/organization/segments');
}

export interface DepartmentOption {
  id: number;
  name: string;
}

export async function getDepartments(): Promise<DepartmentOption[]> {
  return apiFetch('/organization/departments');
}

export async function addComment(investmentId: number, body: string) {
  return apiFetch(`/investments/${investmentId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export async function deleteComment(investmentId: number, commentId: number) {
  const res = await fetch(`/api/investments/${investmentId}/comments/${commentId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || res.statusText);
  }
}

export async function uploadAttachments(investmentId: number, files: File[], attachmentTypeId?: number): Promise<any[]> {
  const formData = new FormData();
  files.forEach(f => formData.append('files', f));
  if (attachmentTypeId) formData.append('attachmentTypeId', String(attachmentTypeId));
  // Use fetch directly — apiFetch sets Content-Type which conflicts with FormData boundary
  const res = await fetch(`/api/investments/${investmentId}/attachments`, { method: 'POST', body: formData });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || 'Upload failed');
  }
  return res.json();
}

export async function deleteAttachment(attachmentId: number): Promise<void> {
  const res = await fetch(`/api/attachments/${attachmentId}`, { method: 'DELETE' });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || 'Delete failed');
  }
}

export function getAttachmentDownloadUrl(attachmentId: number): string {
  return `/api/attachments/${attachmentId}/download`;
}

// ─── Cost Categories & Cost Lines ───

export interface CostCategoryOption {
  id: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export async function getCostCategories(): Promise<CostCategoryOption[]> {
  return apiFetch('/cost-categories');
}

export interface CostLineFormData {
  costCategoryId?: number | null;
  description?: string;
  budgetedAmount: number;
  approvedAmount?: number | null;
  actualAmount?: number;
  forecastAmount?: number | null;
  vendor?: string;
}

export async function addCostLine(investmentId: number, data: CostLineFormData) {
  return apiFetch(`/investments/${investmentId}/cost-lines`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCostLine(id: number, data: Partial<CostLineFormData>) {
  return apiFetch(`/cost-lines/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCostLine(id: number): Promise<void> {
  const res = await fetch(`/api/cost-lines/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || 'Delete failed');
  }
}

// ─── Checklist ───

export async function toggleChecklistItem(investmentId: number, itemId: number): Promise<void> {
  await apiFetch(`/investments/${investmentId}/checklist/${itemId}/toggle`, { method: 'PATCH' });
}

export async function addChecklistItem(investmentId: number, label: string): Promise<void> {
  await apiFetch(`/investments/${investmentId}/checklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label, sortOrder: 999 }),
  });
}

export async function deleteChecklistItem(investmentId: number, itemId: number): Promise<void> {
  await apiFetch(`/investments/${investmentId}/checklist/${itemId}`, { method: 'DELETE' });
}
