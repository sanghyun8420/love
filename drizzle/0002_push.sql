CREATE TABLE love_push_key (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  public_key TEXT NOT NULL,
  private_key TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE love_devices (
  session TEXT PRIMARY KEY NOT NULL REFERENCES love_sessions(digest) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL
);
