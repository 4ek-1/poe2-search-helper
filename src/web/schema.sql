-- The owner's search log on the website (D1). Written by src/web/worker.ts.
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
CREATE INDEX IF NOT EXISTS searchlog_at ON searchlog (at);
-- Wrong owner codes per network (a keyed hash, not the address), for the 15-minute pause.
CREATE TABLE IF NOT EXISTS authfail (
  who TEXT PRIMARY KEY,
  fails INTEGER NOT NULL,
  since INTEGER NOT NULL
);
