CREATE TABLE love_accounts (
  username TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE love_rooms (
  owner TEXT PRIMARY KEY NOT NULL REFERENCES love_accounts(code),
  partner TEXT UNIQUE REFERENCES love_accounts(code),
  version INTEGER NOT NULL,
  data TEXT NOT NULL,
  CHECK(owner <> partner)
);
--> statement-breakpoint
CREATE TABLE love_sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  account TEXT NOT NULL REFERENCES love_accounts(code),
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX love_sessions_expiry ON love_sessions(expires);
--> statement-breakpoint
CREATE TABLE love_limits (
  bucket TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX love_limits_expiry ON love_limits(expires);
