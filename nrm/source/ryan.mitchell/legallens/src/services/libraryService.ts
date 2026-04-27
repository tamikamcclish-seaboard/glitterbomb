/**
 * Clause Library management service
 * Manages preferred clause templates for the organization.
 */

import { ClauseCategory, RiskLevel } from '../models/analysis';

export interface LibraryClause {
  id: string;
  category: ClauseCategory;
  subcategory: string;
  positionTier: 'preferred' | 'acceptable' | 'fallback' | 'unacceptable';
  title: string;
  text: string;
  riskLevel: RiskLevel;
  summary: string;
  tags: string[];
  lastUpdated: Date;
  updatedBy: string;
  usageCount: number;
}

export interface CreateClauseInput {
  category: ClauseCategory;
  subcategory: string;
  positionTier: 'preferred' | 'acceptable' | 'fallback' | 'unacceptable';
  title: string;
  text: string;
  summary: string;
  tags: string[];
}

class LibraryService {
  private clauses: LibraryClause[] = this.getInitialClauses();

  async getAll(category?: ClauseCategory): Promise<LibraryClause[]> {
    await this.delay(300);
    if (category) {
      return this.clauses.filter((c) => c.category === category);
    }
    return [...this.clauses];
  }

  async getById(id: string): Promise<LibraryClause | null> {
    await this.delay(100);
    return this.clauses.find((c) => c.id === id) || null;
  }

  async search(query: string): Promise<LibraryClause[]> {
    await this.delay(200);
    const q = query.toLowerCase();
    return this.clauses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  async create(input: CreateClauseInput): Promise<LibraryClause> {
    await this.delay(500);
    const clause: LibraryClause = {
      id: `USR-${Date.now().toString(36).toUpperCase()}`,
      ...input,
      riskLevel: RiskLevel.Low,
      lastUpdated: new Date(),
      updatedBy: 'developer@seaboard.com',
      usageCount: 0,
    };
    this.clauses.unshift(clause);
    return clause;
  }

  async update(id: string, updates: Partial<CreateClauseInput>): Promise<LibraryClause | null> {
    await this.delay(400);
    const idx = this.clauses.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.clauses[idx] = {
      ...this.clauses[idx],
      ...updates,
      lastUpdated: new Date(),
      updatedBy: 'developer@seaboard.com',
    };
    return this.clauses[idx];
  }

  async remove(id: string): Promise<boolean> {
    await this.delay(300);
    const idx = this.clauses.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    this.clauses.splice(idx, 1);
    return true;
  }

  private delay(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  private getInitialClauses(): LibraryClause[] {
    return [
      {
        id: 'LIA-001-v2',
        category: ClauseCategory.Liability,
        subcategory: 'cap-mutual',
        positionTier: 'preferred',
        title: 'Mutual Liability Cap (12-month fees)',
        text: "Each party's total liability under this Agreement shall not exceed the greater of $500,000 or the total fees paid or payable during the twelve (12) month period preceding the claim.",
        riskLevel: RiskLevel.Low,
        summary: 'Mutual liability cap at 12-month fees or $500K floor.',
        tags: ['liability', 'cap', 'mutual', 'fees'],
        lastUpdated: new Date('2025-11-15'),
        updatedBy: 'legal.admin@seaboard.com',
        usageCount: 34,
      },
      {
        id: 'LIA-002-v1',
        category: ClauseCategory.Liability,
        subcategory: 'cap-extended',
        positionTier: 'acceptable',
        title: 'Extended Liability Cap (24-month fees)',
        text: "Each party's total liability shall not exceed the total fees paid during the twenty-four (24) month period preceding the claim, provided that this limitation shall not apply to claims arising from gross negligence or willful misconduct.",
        riskLevel: RiskLevel.Low,
        summary: '24-month fee cap with gross negligence carve-out.',
        tags: ['liability', 'cap', 'gross negligence', 'extended'],
        lastUpdated: new Date('2025-10-20'),
        updatedBy: 'legal.admin@seaboard.com',
        usageCount: 12,
      },
      {
        id: 'INDEM-001-v3',
        category: ClauseCategory.Indemnification,
        subcategory: 'mutual-indemnification',
        positionTier: 'preferred',
        title: 'Mutual Indemnification (Breach + IP)',
        text: "Each party shall defend, indemnify, and hold harmless the other party from and against any third-party claims, damages, losses, and expenses arising out of the Indemnifying Party's breach, gross negligence, or IP infringement.",
        riskLevel: RiskLevel.Low,
        summary: 'Mutual indemnification for breaches, gross negligence, and IP.',
        tags: ['indemnification', 'mutual', 'IP', 'breach'],
        lastUpdated: new Date('2025-12-01'),
        updatedBy: 'legal.admin@seaboard.com',
        usageCount: 28,
      },
      {
        id: 'IP-001-v2',
        category: ClauseCategory.IntellectualProperty,
        subcategory: 'work-product-ownership',
        positionTier: 'preferred',
        title: 'Company Owns Custom Work Product',
        text: 'All deliverables created specifically for Company shall be owned by Company upon payment. Provider retains ownership of pre-existing IP and grants Company a perpetual, royalty-free, non-exclusive license.',
        riskLevel: RiskLevel.Low,
        summary: 'Company owns custom work product. Provider keeps pre-existing IP with license-back.',
        tags: ['IP', 'ownership', 'work product', 'license'],
        lastUpdated: new Date('2025-09-10'),
        updatedBy: 'gc@seaboard.com',
        usageCount: 45,
      },
      {
        id: 'TERM-002-v1',
        category: ClauseCategory.TermTermination,
        subcategory: 'convenience-termination',
        positionTier: 'preferred',
        title: '60-Day Convenience Termination',
        text: 'Either party may terminate upon sixty (60) days prior written notice. Material breach termination requires thirty (30) day cure period.',
        riskLevel: RiskLevel.Low,
        summary: '60-day convenience termination with 30-day cure period for breach.',
        tags: ['termination', 'convenience', 'cure period', 'notice'],
        lastUpdated: new Date('2025-08-22'),
        updatedBy: 'legal.admin@seaboard.com',
        usageCount: 31,
      },
      {
        id: 'CONF-001-v1',
        category: ClauseCategory.Confidentiality,
        subcategory: 'indefinite-trade-secrets',
        positionTier: 'preferred',
        title: 'Confidentiality with Trade Secret Protection',
        text: 'Each party agrees to hold in confidence all Confidential Information for a period of three (3) years following disclosure; provided that obligations regarding trade secrets shall continue indefinitely.',
        riskLevel: RiskLevel.Low,
        summary: '3-year confidentiality with indefinite trade secret protection.',
        tags: ['confidentiality', 'trade secrets', 'NDA'],
        lastUpdated: new Date('2025-11-30'),
        updatedBy: 'legal.admin@seaboard.com',
        usageCount: 22,
      },
      {
        id: 'DPR-001-v1',
        category: ClauseCategory.DataPrivacy,
        subcategory: 'data-protection',
        positionTier: 'preferred',
        title: 'Data Protection & GDPR Compliance',
        text: 'Provider shall comply with all applicable data protection laws, including GDPR and CCPA. Provider shall implement appropriate technical and organizational measures, provide breach notification within 72 hours, and process personal data only as instructed by Company.',
        riskLevel: RiskLevel.Low,
        summary: 'Comprehensive data protection with GDPR/CCPA compliance and breach notification.',
        tags: ['data privacy', 'GDPR', 'CCPA', 'breach notification'],
        lastUpdated: new Date('2026-01-05'),
        updatedBy: 'privacy@seaboard.com',
        usageCount: 18,
      },
      {
        id: 'GOV-001-v1',
        category: ClauseCategory.DisputeResolution,
        subcategory: 'governing-law',
        positionTier: 'preferred',
        title: 'Kansas Governing Law & Venue',
        text: 'This Agreement shall be governed by the laws of the State of Kansas, without regard to conflict of laws principles. Any dispute arising under this Agreement shall be resolved in the state or federal courts located in Shawnee County, Kansas.',
        riskLevel: RiskLevel.Low,
        summary: 'Kansas governing law with Shawnee County venue.',
        tags: ['governing law', 'Kansas', 'venue', 'dispute'],
        lastUpdated: new Date('2025-07-18'),
        updatedBy: 'gc@seaboard.com',
        usageCount: 52,
      },
    ];
  }
}

export const libraryService = new LibraryService();
