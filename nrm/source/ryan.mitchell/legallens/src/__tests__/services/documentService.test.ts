/**
 * Tests for the document service
 * The service operates in mock mode when Office.js is not fully available.
 * We test that methods don't throw and return expected mock values.
 */

// Override Office.onReady to reject so officeReady stays false
(global as any).Office = {
  onReady: jest.fn().mockRejectedValue(new Error('Not in Office')),
};
(global as any).Word = {
  run: jest.fn(),
  ContentControlAppearance: { boundingBox: 'BoundingBox' },
  InsertLocation: { replace: 'Replace' },
};

import { documentService } from '../../services/documentService';

describe('documentService', () => {
  beforeAll(async () => {
    // Initialize sets officeReady = false because onReady rejects
    await documentService.initialize();
  });

  describe('initialize', () => {
    it('initializes without throwing', () => {
      expect(documentService.isOfficeReady()).toBe(false);
    });
  });

  describe('getDocumentContent (mock mode)', () => {
    it('returns a DocumentContent object with text', async () => {
      const content = await documentService.getDocumentContent();
      expect(content).toBeDefined();
      expect(typeof content.text).toBe('string');
      expect(content.text.length).toBeGreaterThan(0);
      expect(content.paragraphs).toBeInstanceOf(Array);
    });
  });

  describe('insertComment (mock mode)', () => {
    it('returns true in mock mode', async () => {
      const result = await documentService.insertComment('test text', 'test comment');
      expect(result).toBe(true);
    });
  });

  describe('insertAllComments (mock mode)', () => {
    it('handles empty list', async () => {
      const count = await documentService.insertAllComments([]);
      expect(count).toBe(0);
    });

    it('returns count of inserted comments', async () => {
      const comments = [
        { searchText: 'text1', commentText: 'comment1' },
        { searchText: 'text2', commentText: 'comment2' },
      ];
      const count = await documentService.insertAllComments(comments);
      expect(count).toBe(2);
    });
  });

  describe('navigateToText (mock mode)', () => {
    it('returns true in mock mode', async () => {
      const result = await documentService.navigateToText('some text');
      expect(result).toBe(true);
    });
  });

  describe('markAsReviewed (mock mode)', () => {
    it('returns true in mock mode', async () => {
      const result = await documentService.markAsReviewed('clause text', 'approved');
      expect(result).toBe(true);
    });
  });

  describe('highlightAllClauses (mock mode)', () => {
    it('returns count in mock mode', async () => {
      const clauses = [
        {
          id: 'c1',
          sectionNumber: '7.1',
          sectionTitle: 'Liability',
          text: 'Some clause text that should be highlighted in the document.',
          category: 'liability' as any,
          riskLevel: 'high' as any,
          confidence: 0.9,
          explanation: 'Test',
          issues: ['Issue 1'],
          recommendedAction: 'escalate' as any,
          startOffset: 0,
          endOffset: 100,
        },
      ];
      const count = await documentService.highlightAllClauses(clauses as any);
      expect(count).toBe(1);
    });

    it('returns 0 for empty list', async () => {
      const count = await documentService.highlightAllClauses([]);
      expect(count).toBe(0);
    });
  });

  describe('clearAllHighlights (mock mode)', () => {
    it('returns 0 in mock mode', async () => {
      const count = await documentService.clearAllHighlights();
      expect(count).toBe(0);
    });
  });

  describe('replaceClauseText (mock mode)', () => {
    it('returns true in mock mode', async () => {
      const result = await documentService.replaceClauseText(
        'original text to replace',
        'new replacement text'
      );
      expect(result).toBe(true);
    });
  });
});
