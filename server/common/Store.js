const { DatabaseSync } = require('node:sqlite');

const EXPIRY_MS = 12 * 60 * 60 * 1000;
const EMPTY_EXPIRY_MS = 60 * 60 * 1000;

/**
 * Keeps rooms and players in SQLite so that games survive a restart. Every call
 * is synchronous: an action is finished before the next one starts, so two
 * players acting at the same moment cannot overwrite each other.
 */
class Store {

  constructor(path = ':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS records (
        kind       TEXT NOT NULL,
        id         TEXT NOT NULL,
        room_id    TEXT NOT NULL,
        data       TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (kind, id)
      );
      CREATE INDEX IF NOT EXISTS records_by_room ON records (room_id);
    `);
    this.selectOne = this.db.prepare('SELECT data FROM records WHERE kind = ? AND id = ?');
    this.selectAll = this.db.prepare('SELECT data FROM records WHERE kind = ? ORDER BY id');
    this.upsert = this.db.prepare(`
      INSERT INTO records (kind, id, room_id, data, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (kind, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
    `);
    this.remove = this.db.prepare('DELETE FROM records WHERE kind = ? AND id = ?');
    this.removeExpired = this.db.prepare(`
      DELETE FROM records WHERE room_id IN (SELECT id FROM records WHERE kind = 'room' AND updated_at < ?)
    `);
    this.removeEmpty = this.db.prepare(`
      DELETE FROM records WHERE kind = 'room' AND updated_at < ? AND json_array_length(data, '$.playerIds') = 0
    `);
  }

  // Returns the stored object, or null.
  get(kind, id) {
    const row = this.selectOne.get(kind, id);
    return row ? JSON.parse(row.data) : null;
  }

  all(kind) {
    return this.selectAll.all(kind).map(row => JSON.parse(row.data));
  }

  set(kind, id, roomId, value) {
    this.upsert.run(kind, id, roomId, JSON.stringify(value), Date.now());
  }

  delete(kind, id) {
    this.remove.run(kind, id);
  }

  // Removes rooms unused for 12 hours together with their players, and rooms
  // without players after one hour.
  purge(now = Date.now()) {
    this.removeExpired.run(now - EXPIRY_MS);
    this.removeEmpty.run(now - EMPTY_EXPIRY_MS);
  }

  // Runs fn so that either all of its changes are kept or none.
  transaction(fn) {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  close() {
    this.db.close();
  }

}

module.exports = Store;
