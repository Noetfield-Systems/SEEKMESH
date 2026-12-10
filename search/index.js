/**
 * SEEKMESH owned lexical search index.
 * FTS5 is the deterministic baseline for the AI-native retrieval stack.
 * This module intentionally does not claim semantic/vector retrieval.
 */
const clean = (value, max = 500) => String(value ?? '')
  .replace(/[\u0000-\u001f\u007f]/g, ' ')
  .trim()
  .slice(0, max);

const tokens = (value) => clean(value, 140)
  .normalize('NFKC')
  .match(/[\p{L}\p{N}_-]+/gu) || [];

export class SearchIndex {
  constructor(db) {
    this.db = db;
    db.exec(`
      CREATE TABLE IF NOT EXISTS search_index_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS search_documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_type TEXT NOT NULL DEFAULT 'resource',
        entity_id INTEGER NOT NULL,
        canonical_url TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT '',
        tags TEXT NOT NULL DEFAULT '',
        source_type TEXT NOT NULL DEFAULT 'unclassified',
        evidence_status TEXT NOT NULL DEFAULT 'unverified',
        published_at TEXT,
        modified_at TEXT,
        fetched_at TEXT,
        indexed_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(entity_type, entity_id),
        UNIQUE(canonical_url)
      );
      CREATE VIRTUAL TABLE IF NOT EXISTS search_documents_fts USING fts5(
        title, description, body, category, tags,
        content='search_documents',
        content_rowid='id',
        tokenize='unicode61 remove_diacritics 2'
      );
      CREATE TRIGGER IF NOT EXISTS search_documents_ai AFTER INSERT ON search_documents BEGIN
        INSERT INTO search_documents_fts(rowid,title,description,body,category,tags)
        VALUES(new.id,new.title,new.description,new.body,new.category,new.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS search_documents_ad AFTER DELETE ON search_documents BEGIN
        INSERT INTO search_documents_fts(search_documents_fts,rowid,title,description,body,category,tags)
        VALUES('delete',old.id,old.title,old.description,old.body,old.category,old.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS search_documents_au AFTER UPDATE ON search_documents BEGIN
        INSERT INTO search_documents_fts(search_documents_fts,rowid,title,description,body,category,tags)
        VALUES('delete',old.id,old.title,old.description,old.body,old.category,old.tags);
        INSERT INTO search_documents_fts(rowid,title,description,body,category,tags)
        VALUES(new.id,new.title,new.description,new.body,new.category,new.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS resources_search_ai AFTER INSERT ON resources BEGIN
        INSERT INTO search_documents(entity_type,entity_id,canonical_url,title,description,body,category,tags,source_type,evidence_status)
        VALUES('resource',new.id,new.url,new.name,new.description,new.description,new.category,new.tags,new.source,
          CASE WHEN new.source='community' THEN 'human_reviewed_listing' ELSE 'editorial_seed' END)
        ON CONFLICT(entity_type,entity_id) DO UPDATE SET
          canonical_url=excluded.canonical_url,title=excluded.title,description=excluded.description,
          body=excluded.body,category=excluded.category,tags=excluded.tags,source_type=excluded.source_type,
          evidence_status=excluded.evidence_status,indexed_at=datetime('now');
      END;
      CREATE TRIGGER IF NOT EXISTS resources_search_au AFTER UPDATE ON resources BEGIN
        INSERT INTO search_documents(entity_type,entity_id,canonical_url,title,description,body,category,tags,source_type,evidence_status)
        VALUES('resource',new.id,new.url,new.name,new.description,new.description,new.category,new.tags,new.source,
          CASE WHEN new.source='community' THEN 'human_reviewed_listing' ELSE 'editorial_seed' END)
        ON CONFLICT(entity_type,entity_id) DO UPDATE SET
          canonical_url=excluded.canonical_url,title=excluded.title,description=excluded.description,
          body=excluded.body,category=excluded.category,tags=excluded.tags,source_type=excluded.source_type,
          evidence_status=excluded.evidence_status,indexed_at=datetime('now');
      END;
      CREATE TRIGGER IF NOT EXISTS resources_search_ad AFTER DELETE ON resources BEGIN
        DELETE FROM search_documents WHERE entity_type='resource' AND entity_id=old.id;
      END;
    `);
    // Backfill legacy resources once; triggers maintain future inserts and edits.
    db.exec(`
      INSERT INTO search_documents(entity_type,entity_id,canonical_url,title,description,body,category,tags,source_type,evidence_status)
      SELECT 'resource',r.id,r.url,r.name,r.description,r.description,r.category,r.tags,r.source,
        CASE WHEN r.source='community' THEN 'human_reviewed_listing' ELSE 'editorial_seed' END
      FROM resources r
      WHERE NOT EXISTS (
        SELECT 1 FROM search_documents d WHERE d.entity_type='resource' AND d.entity_id=r.id
      );
    `);
    const rebuilt = db.prepare("SELECT value FROM search_index_meta WHERE key='fts_rebuilt'").get();
    if (!rebuilt) {
      db.exec("INSERT INTO search_documents_fts(search_documents_fts) VALUES('rebuild'); INSERT INTO search_index_meta(key,value) VALUES('fts_rebuilt','1')");
    }
  }

  search(query, { category = '', limit = 10 } = {}) {
    const terms = tokens(query);
    if (!terms.length && clean(query, 140)) return [];
    const take = Math.max(1, Math.min(20, Number(limit) || 10));
    const cat = clean(category, 80);
    const params = [];
    let where = '';
    if (terms.length) {
      where = 'WHERE search_documents_fts MATCH ?';
      // Quoting each token prevents user-controlled FTS operators from changing the query.
      params.push(terms.slice(0, 10).map(term => '"' + term.replace(/"/g, '""') + '"').join(' AND '));
    }
    if (cat && cat !== 'All') {
      where += where ? ' AND d.category = ?' : 'WHERE d.category = ?';
      params.push(cat);
    }
    params.push(take);
    const sql = `
      SELECT d.id,d.entity_type,d.entity_id,d.canonical_url AS url,d.title AS name,
        d.description,d.category,d.tags,d.source_type AS source,d.evidence_status,
        d.published_at,d.modified_at,d.fetched_at,d.indexed_at,
        ${terms.length ? 'bm25(search_documents_fts,8.0,3.0,1.0,2.0,1.0)' : '0'} AS rank
      FROM search_documents d
      ${terms.length ? 'JOIN search_documents_fts ON search_documents_fts.rowid=d.id' : ''}
      ${where}
      ORDER BY ${terms.length ? 'rank ASC,' : ''} d.title COLLATE NOCASE ASC
      LIMIT ?
    `;
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((row, index) => ({
      id: 'doc_' + row.id,
      title: row.name,
      url: row.url,
      snippet: row.description,
      category: row.category,
      tags: row.tags,
      source: row.source,
      evidenceStatus: row.evidence_status,
      timestamps: {
        publishedAt: row.published_at || null,
        modifiedAt: row.modified_at || null,
        fetchedAt: row.fetched_at || null,
        indexedAt: row.indexed_at
      },
      retrieval: {
        method: terms.length ? 'fts5_bm25' : 'browse',
        rank: index + 1,
        lexicalScore: terms.length ? Number((-row.rank).toFixed(6)) : null
      },
      warnings: ['Lexical baseline only; semantic retrieval is not enabled.']
    }));
  }

  stats() {
    return {
      documents: this.db.prepare('SELECT COUNT(*) AS n FROM search_documents').get().n,
      index: 'sqlite_fts5',
      retrieval: 'lexical_only',
      semanticEnabled: false
    };
  }
}
