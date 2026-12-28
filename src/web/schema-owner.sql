-- The owner's lane (D1 binding DB). Written by src/web/worker.ts. Safe to run again on the database
-- made before 3.1.0: it only adds what is missing and keeps every row.
CREATE TABLE IF NOT EXISTS searchlog (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  v TEXT,
  src TEXT NOT NULL,
  text TEXT NOT NULL,
  how TEXT,
  ok INTEGER,
  cant TEXT,
  q TEXT,
  opened TEXT,
  openedAt TEXT,
  found TEXT,
  why TEXT
);
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  v TEXT,
  message TEXT NOT NULL
);
-- Wrong owner codes per network (a keyed hash, not the address), for the 15-minute pause.
CREATE TABLE IF NOT EXISTS authfail (
  who TEXT PRIMARY KEY,
  fails INTEGER NOT NULL,
  since INTEGER NOT NULL
);
-- The daily Google Script's door: SHA-256 of its key, never the key. No row = closed.
CREATE TABLE IF NOT EXISTS logdoor (
  name TEXT PRIMARY KEY CHECK (name = 'export'),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64)
) WITHOUT ROWID;
-- Was only needed by the old way of trimming; every saved search had to write it too.
DROP INDEX IF EXISTS searchlog_at;
