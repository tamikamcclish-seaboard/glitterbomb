/**
 * Office.js document interaction service
 * Provides Word API integration for document reading, comment insertion,
 * clause highlighting, and review tracking.
 */

import { ClauseAnalysis, RiskLevel } from '../models/analysis';

export interface DocumentContent {
  text: string;
  paragraphs: ParagraphInfo[];
  ooxml?: string;
}

export interface ParagraphInfo {
  text: string;
  style: string;
  index: number;
}

const RISK_COLORS: Record<RiskLevel, string> = {
  [RiskLevel.Low]: '#107C10',
  [RiskLevel.Medium]: '#FFB900',
  [RiskLevel.High]: '#D13438',
  [RiskLevel.Critical]: '#6E0811',
};

class DocumentService {
  private officeReady = false;

  async initialize(): Promise<void> {
    try {
      await Office.onReady();
      this.officeReady = true;
    } catch {
      console.warn('Office.js not available (running outside Word)');
      this.officeReady = false;
    }
  }

  isOfficeReady(): boolean {
    return this.officeReady;
  }

  /**
   * Extract full document text content.
   * Throws if Office.js is not available — callers should handle the error.
   */
  async getDocumentContent(): Promise<DocumentContent> {
    if (!this.officeReady) {
      throw new Error(
        'Cannot read document: Office.js is not available. ' +
        'Make sure the add-in is loaded inside Word.'
      );
    }

    return new Promise((resolve, reject) => {
      Word.run(async (context) => {
        try {
          const body = context.document.body;
          body.load('text');

          const paragraphs = body.paragraphs;
          paragraphs.load('items');

          await context.sync();

          paragraphs.load('text,style');
          await context.sync();

          const paragraphInfos: ParagraphInfo[] = paragraphs.items.map(
            (p, i) => ({
              text: p.text,
              style: p.style,
              index: i,
            })
          );

          resolve({
            text: body.text,
            paragraphs: paragraphInfos,
          });
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Get document as OOXML for server-side processing
   */
  async getDocumentOoxml(): Promise<string> {
    if (!this.officeReady) {
      return '<mock-ooxml/>';
    }

    return new Promise((resolve, reject) => {
      Word.run(async (context) => {
        try {
          const body = context.document.body;
          const ooxml = body.getOoxml();
          await context.sync();
          resolve(ooxml.value);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Insert a comment on a text range
   */
  async insertComment(
    searchText: string,
    commentText: string
  ): Promise<boolean> {
    if (!this.officeReady) {
      console.log(`[Mock] Would insert comment on "${searchText}": ${commentText}`);
      return true;
    }

    return new Promise((resolve, reject) => {
      Word.run(async (context) => {
        try {
          const results = context.document.body.search(searchText, {
            matchCase: false,
            matchWholeWord: false,
          });
          results.load('items');
          await context.sync();

          if (results.items.length > 0) {
            results.items[0].insertComment(commentText);
            await context.sync();
            resolve(true);
          } else {
            resolve(false);
          }
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Insert multiple comments from analysis results
   */
  async insertAllComments(
    comments: Array<{ searchText: string; commentText: string }>
  ): Promise<number> {
    let inserted = 0;
    for (const comment of comments) {
      const success = await this.insertComment(
        comment.searchText,
        comment.commentText
      );
      if (success) inserted++;
    }
    return inserted;
  }

  /**
   * Navigate to and select text in the document.
   * Returns true if found and selected, false if not found.
   */
  async navigateToText(searchText: string): Promise<boolean> {
    if (!this.officeReady) {
      console.warn('navigateToText: Office.js not available');
      return false;
    }

    return new Promise((resolve, reject) => {
      Word.run(async (context) => {
        try {
          const results = context.document.body.search(searchText, {
            matchCase: false,
            matchWholeWord: false,
          });
          results.load('items');
          await context.sync();

          if (results.items.length > 0) {
            results.items[0].select();
            await context.sync();
            resolve(true);
          } else {
            resolve(false);
          }
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Mark a range with a content control
   */
  async markAsReviewed(
    searchText: string,
    status: 'approved' | 'pending' | 'rejected'
  ): Promise<boolean> {
    if (!this.officeReady) {
      console.log(`[Mock] Would mark as ${status}: "${searchText}"`);
      return true;
    }

    return new Promise((resolve, reject) => {
      Word.run(async (context) => {
        try {
          const results = context.document.body.search(searchText, {
            matchCase: false,
            matchWholeWord: false,
          });
          results.load('items');
          await context.sync();

          if (results.items.length > 0) {
            const control = results.items[0].insertContentControl();
            control.tag = `legallens-reviewed-${Date.now()}`;
            control.title = `Reviewed: ${status}`;
            control.appearance = Word.ContentControlAppearance.boundingBox;

            const colorMap = {
              approved: '#107C10',
              pending: '#FFB900',
              rejected: '#D13438',
            };
            control.color = colorMap[status];

            if (status === 'approved') {
              control.cannotEdit = true;
            }

            await context.sync();
            resolve(true);
          } else {
            resolve(false);
          }
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * Highlight all flagged clauses in the document with risk-colored content controls
   */
  async highlightAllClauses(clauses: ClauseAnalysis[]): Promise<number> {
    const flagged = clauses.filter((c) => c.riskLevel !== RiskLevel.Low);
    let highlighted = 0;

    if (!this.officeReady) {
      console.log(`[Mock] Would highlight ${flagged.length} clauses`);
      return flagged.length;
    }

    for (const clause of flagged) {
      try {
        const success = await this.highlightClause(clause);
        if (success) highlighted++;
      } catch (err) {
        console.warn(`Failed to highlight clause ${clause.id}:`, err);
      }
    }
    return highlighted;
  }

  /**
   * Highlight a single clause with a colored content control
   */
  async highlightClause(clause: ClauseAnalysis): Promise<boolean> {
    const searchText = clause.text.substring(0, 80);
    const color = RISK_COLORS[clause.riskLevel];

    if (!this.officeReady) {
      console.log(`[Mock] Would highlight "${searchText}" as ${clause.riskLevel}`);
      return true;
    }

    return new Promise((resolve) => {
      Word.run(async (context) => {
        try {
          const results = context.document.body.search(searchText, {
            matchCase: false,
            matchWholeWord: false,
          });
          results.load('items');
          await context.sync();

          if (results.items.length > 0) {
            const range = results.items[0];
            const control = range.insertContentControl();
            control.tag = `legallens-${clause.id}`;
            control.title = `${clause.riskLevel.toUpperCase()}: ${clause.sectionTitle}`;
            control.appearance = Word.ContentControlAppearance.boundingBox;
            control.color = color;
            control.cannotDelete = false;
            control.cannotEdit = false;
            await context.sync();
            resolve(true);
          } else {
            resolve(false);
          }
        } catch {
          resolve(false);
        }
      });
    });
  }

  /**
   * Remove all LegalLens content controls from the document
   */
  async clearAllHighlights(): Promise<number> {
    if (!this.officeReady) {
      console.log('[Mock] Would clear all highlights');
      return 0;
    }

    return new Promise((resolve) => {
      Word.run(async (context) => {
        try {
          const controls = context.document.contentControls;
          controls.load('items,tag');
          await context.sync();

          let removed = 0;
          for (const control of controls.items) {
            if (control.tag?.startsWith('legallens-')) {
              control.delete(false); // false = keep content
              removed++;
            }
          }
          await context.sync();
          resolve(removed);
        } catch {
          resolve(0);
        }
      });
    });
  }

  /**
   * Replace a clause's text with suggested language in the document
   */
  async replaceClauseText(
    originalText: string,
    newText: string
  ): Promise<boolean> {
    if (!this.officeReady) {
      console.log(`[Mock] Would replace "${originalText.substring(0, 40)}..." with new text`);
      return true;
    }

    return new Promise((resolve) => {
      Word.run(async (context) => {
        try {
          const results = context.document.body.search(
            originalText.substring(0, 80),
            { matchCase: false, matchWholeWord: false }
          );
          results.load('items');
          await context.sync();

          if (results.items.length > 0) {
            results.items[0].insertText(newText, Word.InsertLocation.replace);
            await context.sync();
            resolve(true);
          } else {
            resolve(false);
          }
        } catch {
          resolve(false);
        }
      });
    });
  }

  /**
   * Mock content for development outside Word
   */
  private getMockContent(): DocumentContent {
    return {
      text: `MASTER SERVICES AGREEMENT

This Master Services Agreement ("Agreement") is entered into as of January 1, 2026 ("Effective Date") by and between Seaboard Foods, LLC ("Company") and Acme Technology Solutions, Inc. ("Provider").

1. DEFINITIONS
"Confidential Information" means any non-public information disclosed by one party to the other.
"Services" means the technology consulting services described in Exhibit A.

2. SCOPE OF SERVICES
Provider shall perform the Services in accordance with the specifications set forth in each Statement of Work.

3. PAYMENT TERMS
Company shall pay Provider within forty-five (45) days of receipt of a valid invoice. Late payments shall accrue interest at the rate of 1.5% per month.

4. INTELLECTUAL PROPERTY
All intellectual property created by Provider in the performance of Services shall be the sole and exclusive property of Provider.

5. CONFIDENTIALITY
5.1 Each party agrees to hold in confidence all Confidential Information of the other party for a period of two (2) years following disclosure.
5.2 The receiving party shall indemnify and hold harmless the disclosing party from all claims arising from unauthorized disclosure.

6. INDEMNIFICATION
Provider shall indemnify, defend, and hold harmless Company from any third-party claims arising out of Provider's performance of Services, provided that Company provides prompt written notice.

7. LIMITATION OF LIABILITY
7.1 Provider's total liability under this Agreement shall not exceed fifty thousand dollars ($50,000).
7.2 In no event shall either party be liable for any consequential, incidental, indirect, or special damages.

8. TERM AND TERMINATION
8.1 This Agreement shall have an initial term of twelve (12) months from the Effective Date.
8.2 Either party may terminate this Agreement with fifteen (15) days written notice.
8.3 Upon termination, all licenses granted herein shall immediately terminate.

9. GOVERNING LAW
This Agreement shall be governed by the laws of the State of Kansas.

10. ENTIRE AGREEMENT
This Agreement constitutes the entire agreement between the parties.`,
      paragraphs: [
        { text: 'MASTER SERVICES AGREEMENT', style: 'Title', index: 0 },
        { text: 'This Master Services Agreement...', style: 'Normal', index: 1 },
      ],
    };
  }
}

export const documentService = new DocumentService();
