-- Free roasts. One row per roast; cached by url_key for ROAST_CACHE_HOURS.
CREATE TABLE roasts (
  id           TEXT PRIMARY KEY,
  url          TEXT NOT NULL,
  url_key      TEXT NOT NULL,
  ip_hash      TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  title        TEXT NOT NULL DEFAULT '',
  engine       TEXT NOT NULL,
  has_shot     INTEGER NOT NULL DEFAULT 0,
  fingerprints TEXT NOT NULL,  -- JSON
  result       TEXT NOT NULL,  -- JSON (RoastResult)
  snapshot     TEXT NOT NULL   -- JSON: page text + metadata, reused by the paid report
);
CREATE INDEX roasts_url_key ON roasts (url_key, created_at);
CREATE INDEX roasts_ip ON roasts (ip_hash, created_at);
CREATE INDEX roasts_created ON roasts (created_at);

-- Paid reports. The token is the buyer's private link.
CREATE TABLE reports (
  token             TEXT PRIMARY KEY,
  roast_id          TEXT NOT NULL REFERENCES roasts (id),
  created_at        TEXT NOT NULL,
  status            TEXT NOT NULL,  -- pending_payment | paid | generating | ready | failed
  stripe_session_id TEXT,
  started_at        TEXT,
  finished_at       TEXT,
  error             TEXT,
  result            TEXT            -- JSON (ReportResult)
);
CREATE INDEX reports_roast ON reports (roast_id);
CREATE INDEX reports_session ON reports (stripe_session_id);
