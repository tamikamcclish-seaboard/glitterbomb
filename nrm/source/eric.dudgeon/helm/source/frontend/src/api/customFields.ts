import { apiFetch } from './client';

export interface CustomField {
  id: number;
  sectionId: number;
  fieldName: string;
  sequence: number;
  description: string | null;
  isRequired: boolean;
  requiredForApproval: boolean;
  allowMultiple: boolean;
  useAsFilter: boolean;
  showInEmails: boolean;
  fieldType: string;
}

export interface CustomFieldSection {
  id: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
  fields: CustomField[];
}

export async function getCustomFieldSections(): Promise<CustomFieldSection[]> {
  return apiFetch('/settings/custom-fields/sections');
}

export async function createSection(data: { name: string; sortOrder?: number }): Promise<CustomFieldSection> {
  return apiFetch('/settings/custom-fields/sections', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSection(id: number, data: Partial<{ name: string; sortOrder: number; isActive: boolean }>): Promise<CustomFieldSection> {
  return apiFetch(`/settings/custom-fields/sections/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteSection(id: number): Promise<void> {
  await apiFetch(`/settings/custom-fields/sections/${id}`, { method: 'DELETE' });
}

export async function createField(sectionId: number, data: Partial<CustomField> & { fieldName: string }): Promise<CustomField> {
  return apiFetch(`/settings/custom-fields/sections/${sectionId}/fields`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateField(id: number, data: Partial<CustomField>): Promise<CustomField> {
  return apiFetch(`/settings/custom-fields/fields/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteField(id: number): Promise<void> {
  await apiFetch(`/settings/custom-fields/fields/${id}`, { method: 'DELETE' });
}

// ─── Investment Custom Field Values ───

export interface CustomFieldWithValue {
  id: number;
  fieldName: string;
  fieldType: string;
  isRequired: boolean;
  description: string | null;
  value: string | null;
}

export interface CustomFieldSectionWithValues {
  id: number;
  name: string;
  sortOrder: number;
  fields: CustomFieldWithValue[];
}

export async function getActiveCustomFieldSections(): Promise<{ sections: CustomFieldSectionWithValues[] }> {
  return apiFetch('/custom-fields/active-sections');
}

export async function getInvestmentCustomFields(investmentId: number): Promise<{ sections: CustomFieldSectionWithValues[] }> {
  return apiFetch(`/investments/${investmentId}/custom-fields`);
}

export async function saveInvestmentCustomFields(investmentId: number, values: Array<{ fieldId: number; value: string | null }>): Promise<void> {
  await apiFetch(`/investments/${investmentId}/custom-fields`, {
    method: 'PUT',
    body: JSON.stringify({ values }),
  });
}
