-- Accounts (magic-link login) and Pro billing state.
CREATE TABLE users (
  id                     TEXT PRIMARY KEY,
  email                  TEXT NOT NULL UNIQUE,
  created_at             TEXT NOT NULL,
  plan                   TEXT NOT NULL DEFAULT 'free',  -- free | pro
  stripe_customer_id     TEXT,
  stripe_subscription_id TEXT,
  subscription_status    TEXT,                          -- Stripe's status, e.g. active, past_due, canceled
  current_period_end     TEXT
);
CREATE INDEX users_customer ON users (stripe_customer_id);

-- One-time login links. Only the SHA-256 of the token is stored.
CREATE TABLE login_tokens (
  token_hash TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at    TEXT
);
CREATE INDEX login_tokens_email ON login_tokens (email, created_at);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users (id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

-- Sites a user tracks over time. Verification unlocks sign-up/form testing by the agent.
CREATE TABLE sites (
  id             TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL REFERENCES users (id),
  url            TEXT NOT NULL,
  url_key        TEXT NOT NULL,
  created_at     TEXT NOT NULL,
  verify_token   TEXT NOT NULL,
  verified_at    TEXT,
  auto_reroast   INTEGER NOT NULL DEFAULT 1,
  last_roast_at  TEXT,
  UNIQUE (user_id, url_key)
);
CREATE INDEX sites_reroast ON sites (auto_reroast, last_roast_at);

ALTER TABLE roasts ADD COLUMN user_id TEXT;
ALTER TABLE roasts ADD COLUMN site_id TEXT;
CREATE INDEX roasts_site ON roasts (site_id, created_at);

-- Agent walkthroughs (Pro).
CREATE TABLE walkthroughs (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users (id),
  site_id     TEXT REFERENCES sites (id),
  url         TEXT NOT NULL,
  mode        TEXT NOT NULL,  -- readonly | verified
  goal        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL,
  status      TEXT NOT NULL,  -- running | done | failed
  started_at  TEXT,
  finished_at TEXT,
  steps       TEXT NOT NULL DEFAULT '[]',  -- JSON: the replay timeline
  result      TEXT,                        -- JSON: findings
  error       TEXT,
  cost_cents  INTEGER
);
CREATE INDEX walkthroughs_user ON walkthroughs (user_id, created_at);
