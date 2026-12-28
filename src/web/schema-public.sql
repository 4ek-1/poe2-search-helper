-- Everybody's lane (D1 binding PUBDB). Written by src/web/worker.ts.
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
-- Entries per network (a keyed hash, not the address) and for everybody ('all:<book>'):
-- number of the minute / hour / day, and how many in it. Rows of earlier days are removed.
CREATE TABLE IF NOT EXISTS loglimit (
  who TEXT PRIMARY KEY,
  m INTEGER NOT NULL, mn INTEGER NOT NULL,
  h INTEGER NOT NULL, hn INTEGER NOT NULL,
  d INTEGER NOT NULL, dn INTEGER NOT NULL
) WITHOUT ROWID;
