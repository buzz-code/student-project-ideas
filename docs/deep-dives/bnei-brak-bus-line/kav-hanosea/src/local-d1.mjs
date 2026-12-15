// מסד נתונים מקומי (SQLite של Node) באותו ממשק כמו D1. לבדיקות, או להרצה בלי הקו.
import { DatabaseSync } from 'node:sqlite';

export function localD1(file) {
  const db = new DatabaseSync(file);
  const norm = row => (row ? { ...row } : null);
  class Stmt {
    constructor(sql, params = []) { this.sql = sql; this.params = params; }
    bind(...params) { return new Stmt(this.sql, params); }
    exec() { const r = db.prepare(this.sql).run(...this.params); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }
    async first() { return norm(db.prepare(this.sql).get(...this.params)); }
    async all() { return { success: true, results: db.prepare(this.sql).all(...this.params).map(norm) }; }
    async run() { return this.exec(); }
  }
  return {
    prepare: sql => new Stmt(sql),
    batch: async stmts => {
      db.exec('BEGIN');
      try { const out = stmts.map(s => s.exec()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}
