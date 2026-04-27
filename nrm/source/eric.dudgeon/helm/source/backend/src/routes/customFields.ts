import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const prisma = new PrismaClient();
const router = Router();

const VALID_FIELD_TYPES = ['text', 'number', 'date', 'currency', 'select', 'multiselect', 'textarea'] as const;

// ═══════════════════════════════════════════════
// SECTIONS
// ═══════════════════════════════════════════════

/**
 * GET /api/settings/custom-fields/sections — List all sections with their fields.
 */
router.get('/api/settings/custom-fields/sections', requireAuth, requireAdmin, async (_req: Request, res: Response) => {
  try {
    const sections = await prisma.customFieldSection.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        fields: {
          orderBy: { sequence: 'asc' },
        },
      },
    });
    res.json(sections);
  } catch (err) {
    console.error('Error fetching custom field sections:', err);
    res.status(500).json({ error: 'Failed to fetch custom field sections' });
  }
});

/**
 * POST /api/settings/custom-fields/sections — Create a section.
 */
router.post('/api/settings/custom-fields/sections', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { name, sortOrder } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'Section name is required' });
      return;
    }
    if (name.length > 200) {
      res.status(400).json({ error: 'Section name must be 200 characters or fewer' });
      return;
    }

    const section = await prisma.customFieldSection.create({
      data: {
        name: name.trim(),
        sortOrder: sortOrder ?? 0,
      },
      include: { fields: true },
    });

    res.status(201).json(section);
  } catch (err) {
    console.error('Error creating custom field section:', err);
    res.status(500).json({ error: 'Failed to create custom field section' });
  }
});

/**
 * PUT /api/settings/custom-fields/sections/:id — Update a section.
 */
router.put('/api/settings/custom-fields/sections/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid section ID' });
      return;
    }

    const { name, sortOrder, isActive } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({ error: 'Section name cannot be empty' });
        return;
      }
      if (name.length > 200) {
        res.status(400).json({ error: 'Section name must be 200 characters or fewer' });
        return;
      }
    }

    const section = await prisma.customFieldSection.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(isActive !== undefined && { isActive }),
      },
      include: { fields: true },
    });

    res.json(section);
  } catch (err) {
    console.error('Error updating custom field section:', err);
    res.status(500).json({ error: 'Failed to update custom field section' });
  }
});

/**
 * DELETE /api/settings/custom-fields/sections/:id — Delete a section (only if it has no fields).
 */
router.delete('/api/settings/custom-fields/sections/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid section ID' });
      return;
    }

    const fieldCount = await prisma.customInvestmentField.count({ where: { sectionId: id } });
    if (fieldCount > 0) {
      res.status(409).json({ error: 'Cannot delete a section that still has fields. Remove all fields first.' });
      return;
    }

    await prisma.customFieldSection.delete({ where: { id } });
    res.json({ message: 'Section deleted' });
  } catch (err) {
    console.error('Error deleting custom field section:', err);
    res.status(500).json({ error: 'Failed to delete custom field section' });
  }
});

// ═══════════════════════════════════════════════
// FIELDS
// ═══════════════════════════════════════════════

/**
 * POST /api/settings/custom-fields/sections/:sectionId/fields — Create a field.
 */
router.post('/api/settings/custom-fields/sections/:sectionId/fields', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const sectionId = parseInt(req.params.sectionId as string);
    if (isNaN(sectionId)) {
      res.status(400).json({ error: 'Invalid section ID' });
      return;
    }

    const { fieldName, sequence, description, isRequired, requiredForApproval, allowMultiple, useAsFilter, showInEmails, fieldType } = req.body;

    if (!fieldName || typeof fieldName !== 'string' || fieldName.trim().length === 0) {
      res.status(400).json({ error: 'Field name is required' });
      return;
    }
    if (fieldName.length > 200) {
      res.status(400).json({ error: 'Field name must be 200 characters or fewer' });
      return;
    }
    if (fieldType && !VALID_FIELD_TYPES.includes(fieldType)) {
      res.status(400).json({ error: `Invalid field type. Must be one of: ${VALID_FIELD_TYPES.join(', ')}` });
      return;
    }

    // Verify section exists
    const section = await prisma.customFieldSection.findUnique({ where: { id: sectionId } });
    if (!section) {
      res.status(404).json({ error: 'Section not found' });
      return;
    }

    const field = await prisma.customInvestmentField.create({
      data: {
        sectionId,
        fieldName: fieldName.trim(),
        sequence: sequence ?? 0,
        description: description ?? null,
        isRequired: isRequired ?? false,
        requiredForApproval: requiredForApproval ?? false,
        allowMultiple: allowMultiple ?? false,
        useAsFilter: useAsFilter ?? false,
        showInEmails: showInEmails ?? false,
        fieldType: fieldType ?? 'text',
      },
    });

    res.status(201).json(field);
  } catch (err) {
    console.error('Error creating custom field:', err);
    res.status(500).json({ error: 'Failed to create custom field' });
  }
});

/**
 * PUT /api/settings/custom-fields/fields/:id — Update a field.
 */
router.put('/api/settings/custom-fields/fields/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid field ID' });
      return;
    }

    const { fieldName, sequence, description, isRequired, requiredForApproval, allowMultiple, useAsFilter, showInEmails, fieldType } = req.body;

    if (fieldName !== undefined) {
      if (typeof fieldName !== 'string' || fieldName.trim().length === 0) {
        res.status(400).json({ error: 'Field name cannot be empty' });
        return;
      }
      if (fieldName.length > 200) {
        res.status(400).json({ error: 'Field name must be 200 characters or fewer' });
        return;
      }
    }
    if (fieldType !== undefined && !VALID_FIELD_TYPES.includes(fieldType)) {
      res.status(400).json({ error: `Invalid field type. Must be one of: ${VALID_FIELD_TYPES.join(', ')}` });
      return;
    }

    const field = await prisma.customInvestmentField.update({
      where: { id },
      data: {
        ...(fieldName !== undefined && { fieldName: fieldName.trim() }),
        ...(sequence !== undefined && { sequence }),
        ...(description !== undefined && { description }),
        ...(isRequired !== undefined && { isRequired }),
        ...(requiredForApproval !== undefined && { requiredForApproval }),
        ...(allowMultiple !== undefined && { allowMultiple }),
        ...(useAsFilter !== undefined && { useAsFilter }),
        ...(showInEmails !== undefined && { showInEmails }),
        ...(fieldType !== undefined && { fieldType }),
      },
    });

    res.json(field);
  } catch (err) {
    console.error('Error updating custom field:', err);
    res.status(500).json({ error: 'Failed to update custom field' });
  }
});

/**
 * DELETE /api/settings/custom-fields/fields/:id — Delete a field and its values.
 */
router.delete('/api/settings/custom-fields/fields/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid field ID' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.customFieldValue.deleteMany({ where: { fieldId: id } });
      await tx.customInvestmentField.delete({ where: { id } });
    });

    res.json({ message: 'Field deleted' });
  } catch (err) {
    console.error('Error deleting custom field:', err);
    res.status(500).json({ error: 'Failed to delete custom field' });
  }
});

// ═══════════════════════════════════════════════
// INVESTMENT CUSTOM FIELD VALUES
// ═══════════════════════════════════════════════

/**
 * GET /api/custom-fields/active-sections — Active sections + fields (no values). No admin required.
 */
router.get('/api/custom-fields/active-sections', requireAuth, async (_req: Request, res: Response) => {
  try {
    const sections = await prisma.customFieldSection.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        fields: {
          orderBy: { sequence: 'asc' },
        },
      },
    });

    const result = sections.map((section) => ({
      id: section.id,
      name: section.name,
      sortOrder: section.sortOrder,
      fields: section.fields.map((field) => ({
        id: field.id,
        fieldName: field.fieldName,
        fieldType: field.fieldType,
        isRequired: field.isRequired,
        description: field.description,
        value: null,
      })),
    }));

    res.json({ sections: result });
  } catch (err) {
    console.error('Error fetching active sections:', err);
    res.status(500).json({ error: 'Failed to fetch active sections' });
  }
});

/**
 * GET /api/investments/:id/custom-fields — Active sections + fields with existing values for this investment.
 */
router.get('/api/investments/:id/custom-fields', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const investment = await prisma.investment.findUnique({ where: { id: investmentId }, select: { id: true } });
    if (!investment) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    const sections = await prisma.customFieldSection.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        fields: {
          orderBy: { sequence: 'asc' },
        },
      },
    });

    const existingValues = await prisma.customFieldValue.findMany({
      where: { investmentId },
    });
    const valueMap = new Map(existingValues.map((v) => [v.fieldId, v.value]));

    const result = sections.map((section) => ({
      id: section.id,
      name: section.name,
      sortOrder: section.sortOrder,
      fields: section.fields.map((field) => ({
        id: field.id,
        fieldName: field.fieldName,
        fieldType: field.fieldType,
        isRequired: field.isRequired,
        description: field.description,
        value: valueMap.get(field.id) ?? null,
      })),
    }));

    res.json({ sections: result });
  } catch (err) {
    console.error('Error fetching investment custom fields:', err);
    res.status(500).json({ error: 'Failed to fetch investment custom fields' });
  }
});

/**
 * PUT /api/investments/:id/custom-fields — Upsert custom field values for an investment.
 */
router.put('/api/investments/:id/custom-fields', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: { id: true, status: true, requestorId: true },
    });
    if (!investment) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    // Only requestor or admin can edit, and only in UNSUBMITTED or REMANDED status
    const user = req.helmUser;
    const isAdmin = user?.systemAdmin || user?.investmentAdmin;
    const isRequestor = user?.id === investment.requestorId;
    if (!isAdmin && !isRequestor) {
      res.status(403).json({ error: 'Not authorized to edit this investment' });
      return;
    }
    if (investment.status !== 'UNSUBMITTED' && investment.status !== 'REMANDED') {
      res.status(400).json({ error: 'Custom fields can only be edited when investment is UNSUBMITTED or REMANDED' });
      return;
    }

    const { values } = req.body;
    if (!Array.isArray(values)) {
      res.status(400).json({ error: 'values must be an array' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      for (const entry of values) {
        const fieldId = Number(entry.fieldId);
        if (isNaN(fieldId)) continue;
        const value = entry.value != null ? String(entry.value) : null;

        const existing = await tx.customFieldValue.findFirst({
          where: { investmentId, fieldId },
        });

        if (existing) {
          await tx.customFieldValue.update({
            where: { id: existing.id },
            data: { value },
          });
        } else if (value != null) {
          await tx.customFieldValue.create({
            data: { investmentId, fieldId, value },
          });
        }
      }
    });

    res.json({ message: 'Custom field values saved' });
  } catch (err) {
    console.error('Error saving custom field values:', err);
    res.status(500).json({ error: 'Failed to save custom field values' });
  }
});

export default router;
