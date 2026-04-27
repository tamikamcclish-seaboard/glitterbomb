/**
 * Microsoft Fabric SQL Endpoint integration
 *
 * Connects to Fabric's SQL analytics endpoint using Entra ID (Azure AD)
 * authentication via DefaultAzureCredential — no passwords needed.
 *
 * Fabric exposes Lakehouse tables and Warehouse tables via a TDS (SQL Server)
 * endpoint. We connect using the standard `mssql` driver, same as any
 * SQL Server / Azure SQL connection.
 *
 * ── Setup in Fabric ──
 *
 * 1. In your Fabric workspace, create a **Lakehouse** called "LegalLens"
 *    (or use an existing Warehouse)
 *
 * 2. Create these tables (via Notebook or SQL endpoint):
 *
 *    CREATE TABLE dbo.clause_library (
 *      id            VARCHAR(50)   PRIMARY KEY,
 *      category      VARCHAR(50)   NOT NULL,
 *      subcategory   VARCHAR(100),
 *      position_tier VARCHAR(20)   NOT NULL,   -- preferred|acceptable|fallback|unacceptable
 *      title         VARCHAR(200)  NOT NULL,
 *      clause_text   VARCHAR(MAX)  NOT NULL,
 *      summary       VARCHAR(500),
 *      tags          VARCHAR(500),             -- comma-separated
 *      usage_count   INT           DEFAULT 0,
 *      created_by    VARCHAR(100),
 *      created_at    DATETIME2     DEFAULT GETDATE(),
 *      updated_at    DATETIME2     DEFAULT GETDATE()
 *    );
 *
 *    CREATE TABLE dbo.analysis_history (
 *      id              VARCHAR(50)   PRIMARY KEY,
 *      document_hash   VARCHAR(100)  NOT NULL,
 *      risk_score      INT           NOT NULL,
 *      risk_level      VARCHAR(20)   NOT NULL,
 *      clauses_analyzed INT          NOT NULL,
 *      clauses_flagged  INT          NOT NULL,
 *      result_json     VARCHAR(MAX)  NOT NULL,   -- full AnalysisResult as JSON
 *      analyzed_by     VARCHAR(100),
 *      analyzed_at     DATETIME2     DEFAULT GETDATE()
 *    );
 *
 * 3. Copy the SQL endpoint from:
 *    Fabric Workspace → Lakehouse → Settings → SQL analytics endpoint
 *    It looks like: "abc123.datawarehouse.fabric.microsoft.com"
 *
 * 4. Set FABRIC_SQL_SERVER and FABRIC_SQL_DATABASE in your function app settings.
 *
 * 5. Grant the Function App's Managed Identity "Member" access to your
 *    Fabric workspace (Workspace → Manage access → Add people or groups).
 */

import sql from 'mssql';
import { DefaultAzureCredential } from '@azure/identity';
import { config } from '../config.js';
import { LibraryClause, CreateClauseInput, ClauseCategory } from '../models/types.js';
import { v4 as uuidv4 } from 'uuid';

let pool: sql.ConnectionPool | null = null;

/**
 * Get a connection pool to the Fabric SQL endpoint.
 * Uses Entra ID token auth — no SQL passwords.
 */
async function getPool(): Promise<sql.ConnectionPool> {
  if (pool?.connected) return pool;

  const credential = new DefaultAzureCredential();
  const tokenResponse = await credential.getToken(
    'https://database.windows.net/.default'
  );

  const sqlConfig: sql.config = {
    server: config.fabric.server,
    database: config.fabric.database,
    authentication: {
      type: 'azure-active-directory-access-token',
      options: {
        token: tokenResponse.token,
      },
    },
    options: {
      encrypt: true,
      trustServerCertificate: false,
    },
    pool: {
      max: 5,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };

  pool = await sql.connect(sqlConfig);
  return pool;
}

// ── Column list (§1.1: never SELECT *) ──

const CLAUSE_COLUMNS = [
  'id', 'category', 'subcategory', 'position_tier', 'title',
  'clause_text', 'summary', 'tags', 'usage_count',
  'created_by', 'created_at', 'updated_at',
].join(', ');

// ── Clause Library CRUD ──

/**
 * Get all clauses, optionally filtered by category
 * §1.1: explicit column list — no SELECT *
 */
export async function getClauses(category?: ClauseCategory): Promise<LibraryClause[]> {
  const db = await getPool();
  let query = `SELECT ${CLAUSE_COLUMNS} FROM dbo.clause_library`;
  const request = db.request();

  if (category) {
    query += ' WHERE category = @category';
    request.input('category', sql.VarChar, category);
  }

  query += ' ORDER BY updated_at DESC';
  const result = await request.query(query);

  return result.recordset.map(rowToClause);
}

/**
 * Search clauses by text across title, clause_text, summary, and tags.
 *
 * §1.1:  explicit column list — no SELECT *
 * §1.10: trailing wildcard only — leading wildcards prevent index usage.
 *        We use 'term%' for index-friendly prefix matching.
 *        If the caller needs substring matching, they should use a
 *        full-text index (CONTAINS) instead of LIKE '%term%'.
 */
export async function searchClauses(query: string): Promise<LibraryClause[]> {
  const db = await getPool();
  const trailingWildcard = `${query}%`; // §1.10: trailing wildcard only

  const result = await db
    .request()
    .input('q', sql.VarChar, trailingWildcard)
    .query(
      `SELECT ${CLAUSE_COLUMNS} FROM dbo.clause_library
       WHERE title LIKE @q OR summary LIKE @q OR tags LIKE @q
       ORDER BY usage_count DESC`
    );

  return result.recordset.map(rowToClause);
}

/**
 * Get a single clause by ID
 * §1.1: explicit column list — no SELECT *
 */
export async function getClauseById(id: string): Promise<LibraryClause | null> {
  const db = await getPool();
  const result = await db
    .request()
    .input('id', sql.VarChar, id)
    .query(`SELECT ${CLAUSE_COLUMNS} FROM dbo.clause_library WHERE id = @id`);

  return result.recordset.length > 0 ? rowToClause(result.recordset[0]) : null;
}

/**
 * Create a new clause
 */
export async function createClause(
  input: CreateClauseInput,
  userId: string
): Promise<LibraryClause> {
  const db = await getPool();
  const id = `${input.category.toUpperCase().slice(0, 4)}-${uuidv4().slice(0, 6)}`;

  await db
    .request()
    .input('id', sql.VarChar, id)
    .input('category', sql.VarChar, input.category)
    .input('subcategory', sql.VarChar, input.subcategory)
    .input('position_tier', sql.VarChar, input.positionTier)
    .input('title', sql.VarChar, input.title)
    .input('clause_text', sql.VarChar, input.text)
    .input('summary', sql.VarChar, input.summary)
    .input('tags', sql.VarChar, input.tags.join(','))
    .input('created_by', sql.VarChar, userId)
    .query(
      `INSERT INTO dbo.clause_library
         (id, category, subcategory, position_tier, title, clause_text, summary, tags, created_by)
       VALUES
         (@id, @category, @subcategory, @position_tier, @title, @clause_text, @summary, @tags, @created_by)`
    );

  const created = await getClauseById(id);
  return created!;
}

/**
 * Update an existing clause
 */
export async function updateClause(
  id: string,
  input: Partial<CreateClauseInput>
): Promise<LibraryClause | null> {
  const db = await getPool();

  const setClauses: string[] = [];
  const request = db.request().input('id', sql.VarChar, id);

  if (input.category !== undefined) {
    setClauses.push('category = @category');
    request.input('category', sql.VarChar, input.category);
  }
  if (input.subcategory !== undefined) {
    setClauses.push('subcategory = @subcategory');
    request.input('subcategory', sql.VarChar, input.subcategory);
  }
  if (input.positionTier !== undefined) {
    setClauses.push('position_tier = @position_tier');
    request.input('position_tier', sql.VarChar, input.positionTier);
  }
  if (input.title !== undefined) {
    setClauses.push('title = @title');
    request.input('title', sql.VarChar, input.title);
  }
  if (input.text !== undefined) {
    setClauses.push('clause_text = @clause_text');
    request.input('clause_text', sql.VarChar, input.text);
  }
  if (input.summary !== undefined) {
    setClauses.push('summary = @summary');
    request.input('summary', sql.VarChar, input.summary);
  }
  if (input.tags !== undefined) {
    setClauses.push('tags = @tags');
    request.input('tags', sql.VarChar, input.tags.join(','));
  }

  if (setClauses.length === 0) return getClauseById(id);

  setClauses.push('updated_at = GETDATE()');

  await request.query(
    `UPDATE dbo.clause_library SET ${setClauses.join(', ')} WHERE id = @id`
  );

  return getClauseById(id);
}

/**
 * Delete a clause
 */
export async function deleteClause(id: string): Promise<boolean> {
  const db = await getPool();
  const result = await db
    .request()
    .input('id', sql.VarChar, id)
    .query('DELETE FROM dbo.clause_library WHERE id = @id');

  return (result.rowsAffected[0] ?? 0) > 0;
}

// ── Analysis History ──

/**
 * Save an analysis result for audit trail / reporting
 */
export async function saveAnalysisHistory(
  analysisId: string,
  documentHash: string,
  riskScore: number,
  riskLevel: string,
  clausesAnalyzed: number,
  clausesFlagged: number,
  resultJson: string,
  userId: string
): Promise<void> {
  const db = await getPool();

  await db
    .request()
    .input('id', sql.VarChar, analysisId)
    .input('document_hash', sql.VarChar, documentHash)
    .input('risk_score', sql.Int, riskScore)
    .input('risk_level', sql.VarChar, riskLevel)
    .input('clauses_analyzed', sql.Int, clausesAnalyzed)
    .input('clauses_flagged', sql.Int, clausesFlagged)
    .input('result_json', sql.VarChar, resultJson)
    .input('analyzed_by', sql.VarChar, userId)
    .query(
      `INSERT INTO dbo.analysis_history
         (id, document_hash, risk_score, risk_level, clauses_analyzed, clauses_flagged, result_json, analyzed_by)
       VALUES
         (@id, @document_hash, @risk_score, @risk_level, @clauses_analyzed, @clauses_flagged, @result_json, @analyzed_by)`
    );
}

// ── Helpers ──

function rowToClause(row: any): LibraryClause {
  return {
    id: row.id,
    category: row.category as ClauseCategory,
    subcategory: row.subcategory || '',
    positionTier: row.position_tier,
    title: row.title,
    text: row.clause_text,
    summary: row.summary || '',
    tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
    usageCount: row.usage_count || 0,
    lastUpdated: row.updated_at || row.created_at,
    createdBy: row.created_by || '',
  };
}
